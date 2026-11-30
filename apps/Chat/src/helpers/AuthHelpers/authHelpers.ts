import { config } from "../../config/config";
import jwt from 'jsonwebtoken'
import { SocketUser } from "../../socket";
export function signSocketToken(user: SocketUser) {
    return jwt.sign(user, config.SOCKET_JWT_SECRET, { expiresIn: '5m' });
}


export function verifySocketToken(token: string): SocketUser {
    const payload = jwt.verify(token, config.SOCKET_JWT_SECRET) as SocketUser;
    return {
        id: payload.id,
        email: payload.id,
        name: payload.name,
        role: payload.role,
    }
}