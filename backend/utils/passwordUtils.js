
const bcrypt = require("bcryptjs");

// Hash a password before storing it
const hashPassword = async (password) => {
    return await bcrypt.hash(password, 12);
};

// Compare entered password with stored hash
const comparePassword = async (password, hashedPassword) => {
    return await bcrypt.compare(password, hashedPassword);
};

module.exports = {
    hashPassword,
    comparePassword
};
