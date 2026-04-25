import { z } from "zod";

const walletRegex = /^0x[a-fA-F0-9]{40}$/;

export const betRequestSchema = z
  .object({
    gameType: z.enum(["coinflip", "dice", "hilo", "slots", "blackjack"]),
    agentWallet: z.string().regex(walletRegex, "agentWallet must be a valid address."),
    betParams: z.record(z.any())
  })
  .superRefine((value, ctx) => {
    if (value.gameType === "coinflip") {
      const choice = value.betParams.choice;
      if (choice !== "heads" && choice !== "tails") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "coinflip requires betParams.choice = heads|tails"
        });
      }
    }

    if (value.gameType === "dice") {
      const threshold = value.betParams.threshold;
      const direction = value.betParams.direction;
      if (![2, 3, 4, 5].includes(Number(threshold))) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "dice requires betParams.threshold in [2,3,4,5]"
        });
      }
      if (direction !== "over" && direction !== "under") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "dice requires betParams.direction = over|under"
        });
      }
    }

    if (value.gameType === "hilo") {
      const choice = value.betParams.choice;
      if (choice !== "higher" && choice !== "lower") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "hilo requires betParams.choice = higher|lower"
        });
      }
    }
  });
