import { Router } from 'express';
import { validate, chatSchema, matchSchema, seatRecommendationSchema } from '../middleware/validator.js';
import { chatWithAI, matchLostFoundWithAI } from '../services/geminiService.js';
import { recommendSeats } from '../services/stadiumRepository.js';

const router = Router();

// GenAI Chat route
router.post('/chat', validate(chatSchema), async (req, res, next) => {
  try {
    const { message, history, language } = req.body;
    const reply = await chatWithAI(message, history, language);
    res.json({ reply });
  } catch (error) {
    next(error);
  }
});

// Lost and Found matching route
router.post('/lost-found/match', validate(matchSchema), async (req, res, next) => {
  try {
    const { itemDescription } = req.body;
    const matches = await matchLostFoundWithAI(itemDescription);
    res.json(matches);
  } catch (error) {
    next(error);
  }
});

router.post('/seat-recommendations', validate(seatRecommendationSchema), async (req, res, next) => {
  try {
    res.json(await recommendSeats(req.body));
  } catch (error) {
    next(error);
  }
});

export default router;
