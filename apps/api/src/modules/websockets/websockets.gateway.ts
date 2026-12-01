import { BadRequestException, Logger } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { PrismaService } from "../../common/prisma/prisma.service";

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  },
  maxHttpBufferSize: 1e6, // 1MB max message size
})
export class WebsocketsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  async afterInit(server: Server) {
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) {
      return;
    }

    try {
      const { createAdapter } = await import("@socket.io/redis-adapter");
      const { createClient } = await import("redis");
      const pubClient = createClient({ url: redisUrl });
      const subClient = pubClient.duplicate();
      await Promise.all([pubClient.connect(), subClient.connect()]);
      server.adapter(createAdapter(pubClient, subClient));
      this.logger.log("Socket.IO Redis adapter enabled for multi-instance scaling");
    } catch (error) {
      this.logger.error("Failed to enable Redis adapter, using in-memory", error);
    }
  }

  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(WebsocketsGateway.name);
  private readonly userSockets = new Map<string, Set<string>>();
  private readonly MAX_ROOMS_PER_CLIENT = 50;

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const cookieToken = client.handshake.headers.cookie
        ?.split(";")
        .map((c) => c.trim())
        .find((c) => c.startsWith("access_token="))
        ?.split("=")[1];
      const token =
        client.handshake.auth.token ||
        client.handshake.headers.authorization?.replace("Bearer ", "") ||
        (cookieToken ? decodeURIComponent(cookieToken) : undefined);

      if (!token) {
        this.logger.warn(
          `Connection rejected: No token provided from ${client.handshake.address}`,
        );
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token);
      const userId = payload.sub;

      if (!userId || typeof userId !== "string") {
        this.logger.warn(
          `Connection rejected: Invalid token payload from ${client.handshake.address}`,
        );
        client.disconnect();
        return;
      }

      // Check if user exists
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true },
      });

      if (!user) {
        this.logger.warn(`Connection rejected: User not found: ${userId}`);
        client.disconnect();
        return;
      }

      // Store socket connection
      if (!this.userSockets.has(userId)) {
        this.userSockets.set(userId, new Set());
      }
      const sockets = this.userSockets.get(userId);
      if (sockets) sockets.add(client.id);

      client.data.userId = userId;
      client.data.connectedAt = Date.now();

      this.logger.log(
        `User connected: ${userId}, socket: ${client.id} from ${client.handshake.address}`,
      );
    } catch {
      this.logger.warn(
        `Connection rejected: Invalid token from ${client.handshake.address}`,
      );
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const userId = client.data.userId;

    if (userId) {
      const sockets = this.userSockets.get(userId);
      if (sockets) {
        sockets.delete(client.id);
        if (sockets.size === 0) {
          this.userSockets.delete(userId);
        }
      }

      this.logger.log(`User disconnected: ${userId}, socket: ${client.id}`);
    }
  }

  private validateId(id: string, fieldName: string): void {
    if (!id || typeof id !== "string" || id.length > 100) {
      throw new BadRequestException(`Invalid ${fieldName}`);
    }
  }

  @SubscribeMessage("join-business")
  async joinBusiness(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { businessId: string },
  ) {
    const userId = client.data.userId;
    const { businessId } = data;

    try {
      this.validateId(businessId, "businessId");

      // Verify user has access to this business
      const membership = await this.prisma.businessMember.findUnique({
        where: {
          userId_businessId: {
            userId,
            businessId,
          },
        },
      });

      if (!membership) {
        this.logger.warn(
          `User ${userId} denied access to business ${businessId}`,
        );
        client.emit("error", { message: "Access denied to this business" });
        return;
      }

      // Check room limit
      if (client.rooms.size >= this.MAX_ROOMS_PER_CLIENT) {
        this.logger.warn(`User ${userId} exceeded room limit`);
        client.emit("error", { message: "Room limit exceeded" });
        return;
      }

      const roomName = `business:${businessId}`;
      client.join(roomName);

      this.logger.log(`User ${userId} joined business room: ${businessId}`);
      client.emit("joined-business", { businessId });
    } catch (error) {
      this.logger.error(`Error joining business room`, error);
      client.emit("error", { message: "Failed to join business room" });
    }
  }

  @SubscribeMessage("leave-business")
  async leaveBusiness(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { businessId: string },
  ) {
    const { businessId } = data;

    try {
      this.validateId(businessId, "businessId");
      const roomName = `business:${businessId}`;
      client.leave(roomName);

      this.logger.log(
        `User ${client.data.userId} left business room: ${businessId}`,
      );
    } catch (error) {
      this.logger.error(`Error leaving business room`, error);
    }
  }

  @SubscribeMessage("join-conversation")
  async joinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; businessId: string },
  ) {
    const userId = client.data.userId;
    const { conversationId, businessId } = data;

    try {
      this.validateId(conversationId, "conversationId");
      this.validateId(businessId, "businessId");

      // Verify user has access to this business and conversation
      const conversation = await this.prisma.conversation.findFirst({
        where: {
          id: conversationId,
          businessId,
        },
      });

      if (!conversation) {
        this.logger.warn(
          `Conversation ${conversationId} not found or access denied for user ${userId}`,
        );
        client.emit("error", {
          message: "Conversation not found or access denied",
        });
        return;
      }

      // Check room limit
      if (client.rooms.size >= this.MAX_ROOMS_PER_CLIENT) {
        this.logger.warn(`User ${userId} exceeded room limit`);
        client.emit("error", { message: "Room limit exceeded" });
        return;
      }

      const roomName = `conversation:${conversationId}`;
      client.join(roomName);

      this.logger.log(
        `User ${userId} joined conversation room: ${conversationId}`,
      );
      client.emit("joined-conversation", { conversationId });
    } catch (error) {
      this.logger.error(`Error joining conversation room`, error);
      client.emit("error", { message: "Failed to join conversation room" });
    }
  }

  @SubscribeMessage("leave-conversation")
  async leaveConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const { conversationId } = data;

    try {
      this.validateId(conversationId, "conversationId");
      const roomName = `conversation:${conversationId}`;
      client.leave(roomName);

      this.logger.log(
        `User ${client.data.userId} left conversation room: ${conversationId}`,
      );
    } catch (error) {
      this.logger.error(`Error leaving conversation room`, error);
    }
  }

  // Helper methods to broadcast events

  broadcastToBusiness(businessId: string, event: string, data: any) {
    this.server.to(`business:${businessId}`).emit(event, data);
  }

  broadcastToConversation(conversationId: string, event: string, data: any) {
    this.server.to(`conversation:${conversationId}`).emit(event, data);
  }

  broadcastToUser(userId: string, event: string, data: any) {
    const sockets = this.userSockets.get(userId);
    if (sockets) {
      sockets.forEach((socketId) => {
        this.server.to(socketId).emit(event, data);
      });
    }
  }
}
