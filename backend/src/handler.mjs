// CallReceipt Lambda entry (Node 24, no deps; AWS SDK v3 is in runtime).
// All logic lives in core.mjs; this file only adapts DynamoDB.
// Routes: POST/GET/DELETE /share (30-day shares, owner-token delete), POST/GET /seal
// (hash-only seal chain, 400-day TTL). CORS is locked to the live origin
// in the Function URL config (template.yaml), not here.
import { DynamoDBClient, GetItemCommand, PutItemCommand, DeleteItemCommand } from "@aws-sdk/client-dynamodb";
import { createHandler, sanitize } from "./core.mjs";

const db = new DynamoDBClient({});
const TABLE = process.env.TABLE;

const STRING_FIELDS = ["pk", "data", "createdAt", "sealId", "hash", "prev", "sealedAt", "deleteTokenHash"];
function marshal(item) {
  const out = {};
  for (const f of STRING_FIELDS) if (item[f] != null) out[f] = { S: String(item[f]) };
  out.ttl = { N: String(item.ttl) };
  return out;
}
function unmarshal(attrs) {
  if (!attrs) return null;
  const out = {};
  for (const f of STRING_FIELDS) if (attrs[f]?.S !== undefined) out[f] = attrs[f].S;
  if (attrs.ttl?.N !== undefined) out.ttl = Number(attrs.ttl.N);
  if (out.prev === undefined) out.prev = null;
  return out;
}

const store = {
  async get(pk) {
    const r = await db.send(new GetItemCommand({ TableName: TABLE, Key: { pk: { S: pk } } }));
    return unmarshal(r.Item);
  },
  async delete(pk) {
    await db.send(new DeleteItemCommand({ TableName: TABLE, Key: { pk: { S: pk } } }));
  },
  async putIfAbsent(item) {
    try {
      await db.send(
        new PutItemCommand({
          TableName: TABLE,
          Item: marshal(item),
          ConditionExpression: "attribute_not_exists(pk)",
        })
      );
      return true;
    } catch (e) {
      if (e?.name === "ConditionalCheckFailedException") return false;
      throw e;
    }
  },
};

export const handler = createHandler({ store });
export { sanitize };
