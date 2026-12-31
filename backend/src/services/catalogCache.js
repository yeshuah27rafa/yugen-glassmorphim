// Only shared, unfiltered public lists use these fixed keys. Never store request or session data.
function createCatalogCache(now = Date.now) {
  const entries = new Map();
  function read(key, ttl, load) {
    const current = entries.get(key);
    if (current && current.until > now()) return current.promise;
    // Concurrent visitors share the database query and serialization, including on a cold start.
    const entry = { until: Infinity };
    entry.promise = Promise.resolve().then(load).then(value => {
      const json = JSON.stringify(value);
      entry.until = now() + ttl;
      return json;
    }).catch(error => {
      if (entries.get(key) === entry) entries.delete(key);
      throw error;
    });
    entries.set(key, entry);
    return entry.promise;
  }
  // Clearing the map also detaches pending reads. They cannot repopulate it after a write.
  return { read, clear: () => entries.clear() };
}

function publicList(key, load, ttl = 5000) {
  return async (req, res) => {
    if (Object.keys(req.query).length) return res.json(await load(req.query));
    const json = await req.app.locals.catalogCache.read(key, ttl, load);
    return res.type("application/json").send(json);
  };
}

function invalidateAfterWrite(req, res, next) {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    res.once("finish", () => {
      if (res.statusCode < 400) req.app.locals.catalogCache.clear();
    });
  }
  next();
}

module.exports = { createCatalogCache, publicList, invalidateAfterWrite };
