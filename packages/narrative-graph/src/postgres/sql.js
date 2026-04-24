export function quoteIdent(id) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(id)) {
        throw new Error(`Unsafe SQL identifier: ${id}`);
    }
    return `"${id}"`;
}
export function table(schema, name) {
    return `${quoteIdent(schema)}.${quoteIdent(name)}`;
}
export async function q(db, text, values) {
    return db.query(text, values ?? []);
}
export async function withTransaction(pool, fn) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const result = await fn(client);
        await client.query("COMMIT");
        return result;
    }
    catch (err) {
        await client.query("ROLLBACK");
        throw err;
    }
    finally {
        client.release();
    }
}
export function vectorLiteral(vector) {
    if (!Array.isArray(vector) || vector.length === 0)
        throw new Error("Embedding vector must be a non-empty array");
    for (const n of vector) {
        if (!Number.isFinite(n))
            throw new Error("Embedding vector contains non-finite number");
    }
    return `[${vector.join(",")}]`;
}
export function embeddingTableName(dimensions) {
    if (![768, 1024, 1536, 3072].includes(dimensions)) {
        throw new Error(`Unsupported embedding dimensions: ${dimensions}`);
    }
    return `rag_embedding_${dimensions}`;
}
