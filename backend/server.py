from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
import httpx
from enum import Enum

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Twelve Data API Configuration
TWELVE_DATA_API_KEY = os.environ.get('TWELVE_DATA_API_KEY')
TWELVE_DATA_BASE_URL = "https://api.twelvedata.com"

# Create the main app
app = FastAPI(title="Trading Signal API")
api_router = APIRouter(prefix="/api")

# ===== MODELS =====

class SignalType(str, Enum):
    BUY = "BUY"
    SELL = "SELL"
    WAIT = "WAIT"

class Market(str, Enum):
    BTC_USD = "BTC/USD"
    EUR_USD = "EUR/USD"
    XAU_USD = "XAU/USD"

class Timeframe(str, Enum):
    FIVE_MIN = "5min"
    FIFTEEN_MIN = "15min"
    THIRTY_MIN = "30min"
    ONE_HOUR = "1h"

class Candle(BaseModel):
    datetime: str
    open: float
    high: float
    low: float
    close: float
    volume: float

class TechnicalIndicators(BaseModel):
    rsi: Optional[float] = None
    macd: Optional[float] = None
    macd_signal: Optional[float] = None
    macd_histogram: Optional[float] = None
    ema_50: Optional[float] = None
    ema_200: Optional[float] = None

class TradingSignal(BaseModel):
    symbol: str
    timeframe: str
    signal: SignalType
    confidence: float
    current_price: float
    indicators: TechnicalIndicators
    last_update: str
    analysis: str

class SignalHistory(BaseModel):
    timestamp: str
    symbol: str
    timeframe: str
    signal: SignalType
    confidence: float
    price: float

class MarketDataResponse(BaseModel):
    candles: List[Candle]
    signal: TradingSignal
    chart_data: List[Dict[str, Any]]

# ===== TECHNICAL INDICATOR CALCULATIONS =====

def calculate_ema(values: List[float], period: int) -> List[Optional[float]]:
    """Calculate Exponential Moving Average"""
    if len(values) < period:
        return [None] * len(values)
    
    emas = [None] * len(values)
    multiplier = 2 / (period + 1)
    
    # Start with SMA for first EMA
    sma = sum(values[:period]) / period
    emas[period - 1] = sma
    
    for i in range(period, len(values)):
        emas[i] = (values[i] - emas[i - 1]) * multiplier + emas[i - 1]
    
    return emas

def calculate_rsi(values: List[float], period: int = 14) -> Optional[float]:
    """Calculate Relative Strength Index"""
    if len(values) < period + 1:
        return None
    
    gains = []
    losses = []
    
    for i in range(1, len(values)):
        change = values[i] - values[i - 1]
        if change > 0:
            gains.append(change)
            losses.append(0)
        else:
            gains.append(0)
            losses.append(abs(change))
    
    if len(gains) < period:
        return None
    
    avg_gain = sum(gains[-period:]) / period
    avg_loss = sum(losses[-period:]) / period
    
    if avg_loss == 0:
        return 100.0
    
    rs = avg_gain / avg_loss
    rsi = 100 - (100 / (1 + rs))
    
    return rsi

def calculate_macd(values: List[float], fast: int = 12, slow: int = 26, signal: int = 9) -> tuple:
    """Calculate MACD, Signal line, and Histogram"""
    if len(values) < slow:
        return None, None, None
    
    ema_fast = calculate_ema(values, fast)
    ema_slow = calculate_ema(values, slow)
    
    macd_line = []
    for i in range(len(values)):
        if ema_fast[i] is not None and ema_slow[i] is not None:
            macd_line.append(ema_fast[i] - ema_slow[i])
        else:
            macd_line.append(None)
    
    # Calculate signal line
    valid_macd = [m for m in macd_line if m is not None]
    if len(valid_macd) < signal:
        return macd_line[-1] if macd_line else None, None, None
    
    signal_line = calculate_ema(valid_macd, signal)
    
    macd_val = macd_line[-1] if macd_line and macd_line[-1] is not None else None
    signal_val = signal_line[-1] if signal_line and signal_line[-1] is not None else None
    histogram = (macd_val - signal_val) if (macd_val is not None and signal_val is not None) else None
    
    return macd_val, signal_val, histogram

def generate_signal(price: float, indicators: TechnicalIndicators) -> tuple[SignalType, float, str]:
    """Generate trading signal based on multiple indicators"""
    signals = []
    reasons = []
    
    # RSI Analysis
    if indicators.rsi is not None:
        if indicators.rsi < 30:
            signals.append('BUY')
            reasons.append(f"RSI oversold ({indicators.rsi:.1f})")
        elif indicators.rsi > 70:
            signals.append('SELL')
            reasons.append(f"RSI overbought ({indicators.rsi:.1f})")
        else:
            signals.append('NEUTRAL')
    
    # MACD Analysis
    if indicators.macd is not None and indicators.macd_signal is not None:
        if indicators.macd > indicators.macd_signal and indicators.macd_histogram and indicators.macd_histogram > 0:
            signals.append('BUY')
            reasons.append("MACD bullish crossover")
        elif indicators.macd < indicators.macd_signal and indicators.macd_histogram and indicators.macd_histogram < 0:
            signals.append('SELL')
            reasons.append("MACD bearish crossover")
        else:
            signals.append('NEUTRAL')
    
    # EMA Analysis
    if indicators.ema_50 is not None and indicators.ema_200 is not None:
        if indicators.ema_50 > indicators.ema_200 and price > indicators.ema_50:
            signals.append('BUY')
            reasons.append("Price above EMA 50, bullish trend")
        elif indicators.ema_50 < indicators.ema_200 and price < indicators.ema_50:
            signals.append('SELL')
            reasons.append("Price below EMA 50, bearish trend")
        else:
            signals.append('NEUTRAL')
    
    # Count signals
    buy_count = signals.count('BUY')
    sell_count = signals.count('SELL')
    total_signals = len(signals)
    
    if total_signals == 0:
        return SignalType.WAIT, 0.0, "Insufficient data"
    
    # Determine final signal
    if buy_count > sell_count and buy_count >= 2:
        confidence = (buy_count / total_signals) * 100
        return SignalType.BUY, confidence, "; ".join(reasons)
    elif sell_count > buy_count and sell_count >= 2:
        confidence = (sell_count / total_signals) * 100
        return SignalType.SELL, confidence, "; ".join(reasons)
    else:
        return SignalType.WAIT, 50.0, "Mixed signals: " + "; ".join(reasons)

# ===== TWELVE DATA CLIENT =====

async def fetch_time_series(symbol: str, interval: str, outputsize: int = 100) -> List[Candle]:
    """Fetch candle data from Twelve Data API"""
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(
                f"{TWELVE_DATA_BASE_URL}/time_series",
                params={
                    "symbol": symbol,
                    "interval": interval,
                    "outputsize": outputsize,
                    "apikey": TWELVE_DATA_API_KEY
                }
            )
            response.raise_for_status()
            data = response.json()
            
            if "values" not in data:
                raise HTTPException(status_code=502, detail=f"No data returned from Twelve Data: {data}")
            
            candles = []
            for value in data["values"]:
                candles.append(Candle(
                    datetime=value["datetime"],
                    open=float(value["open"]),
                    high=float(value["high"]),
                    low=float(value["low"]),
                    close=float(value["close"]),
                    volume=float(value.get("volume", 0))
                ))
            
            return candles
    except httpx.HTTPError as e:
        logging.error(f"HTTP error fetching data: {e}")
        raise HTTPException(status_code=502, detail=f"Failed to fetch market data: {str(e)}")
    except Exception as e:
        logging.error(f"Error fetching data: {e}")
        raise HTTPException(status_code=500, detail=f"Internal error: {str(e)}")

# ===== API ENDPOINTS =====

@api_router.get("/")
async def root():
    return {"message": "Trading Signal API", "status": "active"}

@api_router.get("/market-data", response_model=MarketDataResponse)
async def get_market_data(
    symbol: Market = Query(Market.BTC_USD),
    timeframe: Timeframe = Query(Timeframe.FIVE_MIN)
):
    """Get complete market data including candles, signals, and indicators"""
    try:
        # Fetch candle data
        candles = await fetch_time_series(symbol.value, timeframe.value, outputsize=200)
        
        if not candles:
            raise HTTPException(status_code=404, detail="No candle data available")
        
        # Reverse to get chronological order (oldest first)
        candles.reverse()
        
        # Extract closing prices for calculations
        closes = [c.close for c in candles]
        
        # Calculate technical indicators
        rsi = calculate_rsi(closes, 14)
        macd_val, macd_signal_val, macd_hist = calculate_macd(closes)
        ema_50_list = calculate_ema(closes, 50)
        ema_200_list = calculate_ema(closes, 200)
        
        ema_50 = ema_50_list[-1] if ema_50_list and ema_50_list[-1] is not None else None
        ema_200 = ema_200_list[-1] if ema_200_list and ema_200_list[-1] is not None else None
        
        indicators = TechnicalIndicators(
            rsi=rsi,
            macd=macd_val,
            macd_signal=macd_signal_val,
            macd_histogram=macd_hist,
            ema_50=ema_50,
            ema_200=ema_200
        )
        
        # Get current price
        current_price = candles[-1].close
        
        # Generate signal
        signal_type, confidence, analysis = generate_signal(current_price, indicators)
        
        signal = TradingSignal(
            symbol=symbol.value,
            timeframe=timeframe.value,
            signal=signal_type,
            confidence=round(confidence, 2),
            current_price=current_price,
            indicators=indicators,
            last_update=datetime.now(timezone.utc).isoformat(),
            analysis=analysis
        )
        
        # Save signal to history
        await db.signal_history.insert_one({
            "timestamp": signal.last_update,
            "symbol": symbol.value,
            "timeframe": timeframe.value,
            "signal": signal_type.value,
            "confidence": confidence,
            "price": current_price
        })
        
        # Prepare chart data
        chart_data = []
        for i, candle in enumerate(candles[-100:]):  # Last 100 candles for chart
            chart_data.append({
                "time": candle.datetime,
                "open": candle.open,
                "high": candle.high,
                "low": candle.low,
                "close": candle.close,
                "volume": candle.volume,
                "ema_50": ema_50_list[-(100-i)] if ema_50_list and len(ema_50_list) >= (100-i) and ema_50_list[-(100-i)] is not None else None,
                "ema_200": ema_200_list[-(100-i)] if ema_200_list and len(ema_200_list) >= (100-i) and ema_200_list[-(100-i)] is not None else None
            })
        
        # Reverse candles back to most recent first for response
        candles.reverse()
        
        return MarketDataResponse(
            candles=candles[:50],  # Return last 50 candles
            signal=signal,
            chart_data=chart_data
        )
    
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error in get_market_data: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/signal-history", response_model=List[SignalHistory])
async def get_signal_history(
    symbol: Optional[Market] = None,
    limit: int = Query(50, le=200)
):
    """Get historical signals"""
    try:
        query = {}
        if symbol:
            query["symbol"] = symbol.value
        
        cursor = db.signal_history.find(query, {"_id": 0}).sort("timestamp", -1).limit(limit)
        history = await cursor.to_list(length=limit)
        
        return [
            SignalHistory(
                timestamp=h["timestamp"],
                symbol=h["symbol"],
                timeframe=h["timeframe"],
                signal=SignalType(h["signal"]),
                confidence=h["confidence"],
                price=h["price"]
            )
            for h in history
        ]
    except Exception as e:
        logging.error(f"Error fetching signal history: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()