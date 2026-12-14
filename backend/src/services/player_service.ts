
import { prisma } from "../lib/prisma.js";

export const getAllPlayers = async () => {
  return await prisma.player.findMany();
};

export const getPlayer = async (id: number) => {
  return await prisma.player.findUnique({
    where: { id },
  });
};

export const createNewPlayer = async (data: {
  name: string;
  country?: string;
  battingStyle?: string;
  bowlingStyle?: string;
  role?: string;
}) => {
  return await prisma.player.create({
    data,
  });
};

export const updateExistingPlayer = async (
  id: number,
  data: {
    name?: string;
    country?: string | null;
    battingStyle?: string | null;
    bowlingStyle?: string | null;
    role?: string | null;
  }
) => {
  return await prisma.player.update({
    where: { id },
    data,
  });
};

export const removePlayer = async (id: number) => {
  return await prisma.player.delete({
    where: { id },
  });
};
