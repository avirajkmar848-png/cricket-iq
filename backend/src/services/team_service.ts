
import { prisma } from "../lib/prisma.js";

export const getAllTeams = async () => {
  return await prisma.team.findMany();
};

export const getTeam = async (id: number) => {
  return await prisma.team.findUnique({
    where: { id },
  });
};

export const createNewTeam = async (data: {
  name: string;
  shortName: string;
  country?: string;
}) => {
  return await prisma.team.create({
    data,
  });
};

export const updateExistingTeam = async (
  id: number,
  data: {
    name?: string;
    shortName?: string;
    country?: string | null;
  }
) => {
  return await prisma.team.update({
    where: { id },
    data,
  });
};

export const removeTeam = async (id: number) => {
  return await prisma.team.delete({
    where: { id },
  });
};
