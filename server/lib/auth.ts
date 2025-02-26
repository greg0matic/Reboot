import jwt from "jsonwebtoken";

export function authenticateJWT(req, res, next) {
    const JWT_SECRET = process.env.JWT_SECRET;
    const authHeader = req.headers["authorization"];

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({message: "Unauthorized: No token provided"});
    }

    const token = authHeader.split(" ")[1]; // Extract token
    let tok;
    try {
        tok = jwt.verify(token, JWT_SECRET);
    } catch (e) {
        return res.status(401).json({message: `Unauthorized: ${e}`});
    }
    req.user = tok; // Store decoded token in request
    next();
}
