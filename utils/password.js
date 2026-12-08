const argon2 = require("argon2");

const HASH_OPTIONS = {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
};

async function hashPassword(password) {
    return await argon2.hash(password, HASH_OPTIONS);
}

async function verifyPassword(hash, password) {
    return await argon2.verify(hash, password);
}

module.exports = {
    hashPassword,
    verifyPassword,
};