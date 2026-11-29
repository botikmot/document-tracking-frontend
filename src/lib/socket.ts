import { io } from "socket.io-client";

export const socket = io(
  "https://trout-techno-attention-feb.trycloudflare.com/", // http://localhost:4000', //
  {
    autoConnect: false,

    transports: ["websocket", "polling"],
  },
);
