import { z } from 'zod';
import { text } from './common.js';

export const aiSearchSchema = z.object({ question: text('La question', 3, 300) });
