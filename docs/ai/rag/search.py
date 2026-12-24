"""The documents nearest to a question, among the ones the key may read."""
import os
import sys

import httpx
from fastembed import TextEmbedding

GATEWAY = os.environ.get("GATEWAY_URL", "http://localhost:8080")
QUERY = """Documents
  .map(p => { title: p.title, body: p.body, distance: cosineDistance(p.embedding, question) })
  .sort(p => cosineDistance(p.embedding, question)).page(1, 3)"""

model = TextEmbedding("BAAI/bge-small-en-v1.5")     # the same model that loaded the documents


def search(question: str, key: str) -> list[dict]:
    vector = next(iter(model.query_embed(question))).tolist()
    response = httpx.post(
        f"{GATEWAY}/execute",
        headers={"X-Api-Key": key},
        json={"query": QUERY, "data": {"question": vector}},
    )
    response.raise_for_status()
    return response.json()


if __name__ == "__main__":
    for row in search(sys.argv[1], os.environ["AGENT_KEY"]):
        print(f"{row['distance']:.2f}  {row['title']}")
