CREATE TABLE IF NOT EXISTS players (id INTEGER PRIMARY KEY, username TEXT, name TEXT NOT NULL, photo_url TEXT);
CREATE TABLE IF NOT EXISTS spins (user_id INTEGER NOT NULL REFERENCES players(id), request_id TEXT NOT NULL, word_id TEXT, rarity TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(user_id,request_id));
CREATE INDEX IF NOT EXISTS spin_time ON spins(user_id,created);
CREATE INDEX IF NOT EXISTS spin_rarity ON spins(rarity,user_id,word_id);
