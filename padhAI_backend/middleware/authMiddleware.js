const jwt = require("jsonwebtoken");
const ApiError = require("../utils/ApiError.js");
const asyncHandler = require("../utils/AsyncHandler.js");
const User = require("../models/user.js");

const verifyJWT = asyncHandler(async (req, _, next) => {
    const token = req.header("Authorization")?.replace("Bearer ", "");
    if (!token) throw new ApiError(401, "Please log in first");

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    } catch {
        throw new ApiError(401, "Your session has expired. Please log in again.");
    }

    // A database failure here must stay a 500. Only a missing user is a 401.
    const user = await User.findById(decoded._id).select("-password");
    if (!user) throw new ApiError(401, "Your session has expired. Please log in again.");

    req.user = user;
    next();
});

module.exports = { verifyJWT };
