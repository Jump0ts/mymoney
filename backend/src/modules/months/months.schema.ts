import { z } from "zod";
import { daySchema } from "../../utils/schemas.js";

export const startSchema = z.object({ startsOn: daySchema });
