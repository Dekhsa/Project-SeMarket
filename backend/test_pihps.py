import asyncio
import httpx
import json
from datetime import datetime

async def test_api():
    async with httpx.AsyncClient() as client:
        now = datetime.now()
        date_str = now.strftime("%d %B %Y")
        timestamp = int(now.timestamp() * 1000)
        
        url = f"https://www.bi.go.id/hargapangan/Website/Home/GetDetailGridData2"
        params = {
            "ProvId": "0",
            "PriceTypeId": "1",
            "ComId": "11",
            "date": date_str,
            "isPasokan": "1",
            "_": timestamp
        }
        
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0"
        }
        
        response = await client.get(url, params=params, headers=headers)
        if response.status_code == 200:
            with open("test_pihps_json.json", "w") as f:
                json.dump(response.json(), f, indent=2)

if __name__ == "__main__":
    asyncio.run(test_api())
