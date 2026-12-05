import jwt from "jsonwebtoken";

const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.set("WWW-Authenticate", "Bearer");
    return res.status(401).json({
      error: "Authentication required",
    });
  }

  const token = authHeader.slice(7);

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    if (!payload.sub || !payload.role) {
      res.set("WWW-Authenticate", "Bearer");
      return res.status(401).json({
        error: "Invalid token",
      });
    }

    req.user = {
      id: payload.sub,
      role: payload.role,
    };

    return next();
  } catch (error) {
    res.set("WWW-Authenticate", "Bearer");
    return res.status(401).json({
      error: "Invalid or expired token",
    });
  }
};

export default requireAuth;