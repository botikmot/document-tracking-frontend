import { io } from "socket.io-client";

export const socket = io(
  "https://functional-closer-again-existed.trycloudflare.com/", // http://localhost:4000', //
  {
    autoConnect: false,

    transports: ["websocket", "polling"],
  },
);
