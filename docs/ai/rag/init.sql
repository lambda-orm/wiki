CREATE TABLE documents (
  id integer PRIMARY KEY,
  title varchar(200) NOT NULL,
  body text NOT NULL,
  area varchar(20) NOT NULL,
  embedding vector(384) NOT NULL,
  VECTOR INDEX ix_embedding (embedding) DISTANCE=cosine
);

-- The user of the Data Gateway: it only reads
CREATE USER gateway_reader IDENTIFIED BY 'gateway-demo';
GRANT SELECT ON rag.documents TO gateway_reader;
