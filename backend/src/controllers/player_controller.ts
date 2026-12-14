import {
  createPlayerSchema,
  updatePlayerSchema,
} from "../validators/player_validator.js";
import type { Request, Response } from "express";

import {
  getAllPlayers,
  getPlayer,
  createNewPlayer,
  updateExistingPlayer,
  removePlayer,
} from "../services/player_service.js";

// GET all players
export const getPlayers = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const players = await getAllPlayers();

    res.status(200).json({
      success: true,
      count: players.length,
      data: players,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch players",
    });
  }
};

// GET player by ID
export const getPlayerById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        success: false,
        message: "Invalid player ID",
      });
      return;
    }

    const player = await getPlayer(id);

    if (!player) {
      res.status(404).json({
        success: false,
        message: "Player not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: player,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch player",
    });
  }
};

// POST create player

export const createPlayer = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const validation = createPlayerSchema.safeParse(req.body);

    // Validate request data
    if (!validation.success) {
      res.status(400).json({
        success: false,
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    // Create player in database
    const player = await createNewPlayer(validation.data);

    // Send success response
    res.status(201).json({
      success: true,
      message: "Player created successfully",
      data: player,
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to create player",
    });
  }
};


// PATCH update player

export const updatePlayer = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    // Validate player ID
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        success: false,
        message: "Invalid player ID",
      });
      return;
    }

    // Validate request body
    const validation = updatePlayerSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    // Update player through service layer
    const player = await updateExistingPlayer(id, validation.data);

    res.status(200).json({
      success: true,
      message: "Player updated successfully",
      data: player,
    });

  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "P2025"
    ) {
      res.status(404).json({
        success: false,
        message: "Player not found",
      });
      return;
    }

    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to update player",
    });
  }
};

// DELETE player
export const deletePlayer = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        success: false,
        message: "Invalid player ID",
      });
      return;
    }

    const player = await removePlayer(id);

    res.status(200).json({
      success: true,
      message: "Player deleted successfully",
      data: player,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "P2025"
    ) {
      res.status(404).json({
        success: false,
        message: "Player not found",
      });
      return;
    }

    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to delete player",
    });
  }
};
