import asyncio
import httpx
import json

GQL_URL = "https://gql.tokopedia.com/graphql/SearchProductV5Query"

SEARCH_QUERY = """
query SearchProductV5Query($params: String!) {
  searchProductV5(params: $params) {
    header {
      totalData
      responseCode
    }
    data {
      products {
        id
        name
        price {
          text
          number
        }
        shop {
          name
        }
      }
    }
  }
}
"""

async def test_tokopedia():
    keyword = "sambal roa"
    page = 1
    params_str = f"device=desktop&navsource=home&ob=23&page={page}&q={keyword}&related=true&rows=10&source=search&st=product&start={((page - 1) * 30)}"

    payload = [{
        "operationName": "SearchProductV5Query",
        "variables": {"params": params_str},
        "query": SEARCH_QUERY,
    }]

    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
        "Accept": "application/json",
        "Content-Type": "application/json",
        "Origin": "https://www.tokopedia.com",
        "Referer": "https://www.tokopedia.com/search",
        "X-Device": "desktop",
    }
    
    async with httpx.AsyncClient() as client:
        print("Sending POST request to Tokopedia V5 API...")
        response = await client.post(GQL_URL, json=payload, headers=headers)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            with open("test_tokopedia_out.json", "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2)
            print("Response mapped fully to json. Check out test_tokopedia_out.json")

if __name__ == "__main__":
    asyncio.run(test_tokopedia())
