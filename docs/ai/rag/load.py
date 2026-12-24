"""Five invented documents with their embeddings, as SQL: your process that loads documents writes them its own way."""
from fastembed import TextEmbedding

DOCUMENTS = [
    ("Opening hours", "The shop answers from Monday to Friday, from 9 to 18.", "public"),
    ("Returns", "A customer can return a product within 30 days, with its receipt.", "public"),
    ("Refunds over 500", "A refund over 500 euros needs the approval of the head of support.", "support"),
    ("Holidays", "Each employee has 25 days of holidays a year, and asks for them two weeks before.", "hr"),
    ("Salary review", "Salaries are reviewed in March. The raise of this year is 3 percent.", "hr"),
]

model = TextEmbedding("BAAI/bge-small-en-v1.5")     # it runs on your machine: 384 dimensions
vectors = model.embed([f"{title}. {body}" for title, body, _ in DOCUMENTS])
for i, ((title, body, area), vector) in enumerate(zip(DOCUMENTS, vectors), start=1):
    print(f"INSERT INTO documents VALUES ({i}, '{title}', '{body}', '{area}', VEC_FromText('{vector.tolist()}'));")
