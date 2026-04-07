import express, {type Express} from "express";
import {createServer, type Server} from "http";
import path from 'path';
import {fileURLToPath} from 'url';
import pg from 'pg';
import {chatMeal, chatMealSuggestion, chatSnapshot, explainBadge, chatNutritionalProfile, chatMealNotes} from "./lib/openai";
import {ChatCompletionMessageParam} from "openai/src/resources/chat/completions";
import {
    ChatConsumeRequest,
    ChatConsumeRequestSchema,
    ChatPostRequest,
    ChatPostRequestSchema,
    MealComponent,
    MealComponentSchema,
    MealMetricsNumerical, MealRequest, MealRequestSchema, MealResponse, MealType,
    NewChatRequest,
    NewChatRequestSchema, NewChatResponse,
    NutritionWeekResponse,
    SnapshotRequest,
    SnapshotRequestSchema, BadgeExplanationRequestSchema,
    WeighRequest,
    WeighRequestSchema,
    MealNotesResponse,
    MealNotesResponseSchema,
    MealNotesRequest,
    MealNotesRequestSchema
} from "../shared/schema";
import {initialMealMessage} from "./lib/prompt";
import {db, getMemoryByUserId} from "../db";
import {chatTable, consumedTable, memoryTable, messageTable, weighTable} from "../db/schema"
import {and, desc, eq, gte, lte, sum} from "drizzle-orm";
import {zodToJsonSchema} from "zod-to-json-schema";
import assert from "node:assert/strict";
import {authenticateJWT} from "./lib/auth";
import OpenAI from 'openai';
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import { spawn } from 'child_process';
import fs from 'fs';
import multer from 'multer';
import {explainBadge} from "./lib/openai";


const {Pool} = pg;

// ES Module dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function registerRoutes(app: Express): void {
    app.use(express.json());
    const upload = multer();

    // Set up EJS as the view engine
    app.set('view engine', 'ejs');
    app.set('views', path.join(__dirname, 'views'));

    // New route for listing all chats
    app.get('/chats', async (req, res) => {
        try {
            const chats = await db.query.chatTable.findMany({
                orderBy: [desc(chatTable.createdAt)],
                with: {
                    messages: {
                        orderBy: [messageTable.messageIndex],
                        where: eq(messageTable.role, 'user'),  // Only get user messages
                        limit: 2,
                    }
                }
            });

            const processedChats = chats.map(chat => ({
                ...chat,
                firstMessage: chat.messages[chat.messages.length - 1]  // 2nd message should be last
            }));

            res.render('chats', {chats: processedChats});
        } catch (error: any) {
            console.error('Error fetching chats:', error);
            res.status(500).send('Error fetching chats');
        }
    });

    // New route for showing individual chat
    app.get('/chats/:id', async (req, res) => {
        try {
            const chatId = req.params.id;
            const messages = await db.query.messageTable.findMany({
                where: eq(messageTable.chatId, chatId),
                orderBy: [messageTable.messageIndex]
            });

            if (!messages.length) {
                return res.status(404).send('Chat not found');
            }

            res.render('chat', {messages});
        } catch (error: any) {
            console.error('Error fetching chat:', error);
            res.status(500).send('Error fetching chat');
        }
    });

    // Health check endpoint with PostgreSQL status
    app.get('/api/health', async (_req, res) => {
        try {
            console.log('DATABASE_URL:', process.env.DATABASE_URL);
            const pool = new Pool({
                connectionString: process.env.DATABASE_URL
            });

            const client = await pool.connect();
            await client.query('SELECT NOW()');
            client.release();

            res.json({
                status: 'healthy',
                database: 'connected',
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            console.error('Database health check failed:', error);
            res.status(500).json({
                status: 'error',
                database: 'disconnected',
                message: 'Database connection failed',
                timestamp: new Date().toISOString()
            });
        }
    });

    app.get('/api/chat/:chatId', authenticateJWT, async (req, res) => {
        const chatId = req.params.chatId;
        let messageRows = await db.query.messageTable.findMany({
            where: eq(messageTable.chatId, chatId),
            orderBy: [messageTable.messageIndex]
        });

        res.json({
            chatId: chatId,
            messages: messageRows.map((r) => {
                let mealComponent: MealComponent | null = null;
                if (r.role === 'assistant') {
                    mealComponent = MealComponentSchema.parse(JSON.parse(r.content));
                }
                return {
                    role: r.role,
                    content: r.content,
                    messageIndex: Number(r.messageIndex),
                    mealComponent: mealComponent,
                };
            })
        });
    });

    app.post('/api/chat/new', authenticateJWT, async (req, res) => {
        let body: NewChatRequest;
        try {
            body = NewChatRequestSchema.parse(req.body);
        } catch (error) {
            res.status(400);
            return;
        }

        const chatId = body.chatId;
        const chatRow = await db.insert(chatTable).values({
            id: body.chatId,
            userId: req.user.sub,
        }).returning();

        let messages: Array<MealChatMessage> = [];

        // If passed an initial message then store it and request completion
        if (body.preset) {
            const chatResponse = await chatMeal({messages: [{
                role: 'user',
                content: body.preset,
            }]});

            messages = [{
                content: body.preset,
                role: 'user',
                messageIndex: 0,
                mealComponent: null,
            }, {
                content: JSON.stringify(chatResponse),
                role: 'assistant',
                messageIndex: 1,
                mealComponent: chatResponse
            }];
            await db.insert(messageTable).values(messages.map((m) => {
                return {...m, chatId: chatId};
            }));
        }

        const ret: NewChatResponse = {
            chatId: chatId,
            messages: messages
        };
        res.json(ret);
    });

    app.post('/api/chat/post', authenticateJWT, async (req, res) => {
        let body: ChatPostRequest;
        try {
            body = ChatPostRequestSchema.parse(req.body);
        } catch (error) {
            res.status(400);
            return;
        }
        const chatId = body.chatId;

        // Load all messages in the chat.
        let messageRows = await db.query.messageTable.findMany({
            where: eq(messageTable.chatId, chatId),
            orderBy: [messageTable.messageIndex]
        });
        let maxMessageIndex = -1n;
        if (messageRows.length) {
            // This works because the list is already sorted.
            maxMessageIndex = messageRows[messageRows.length - 1].messageIndex;
        }

        const newMessage = {
            role: 'user',
            content: body.message
        };
        const messages = [...messageRows.map(row => {
            return {
                role: row.role,
                content: row.content,
            };
        }), newMessage];
        const chatResponse = await chatMeal({messages: messages});

        await db.insert(messageTable).values([{
            ...newMessage,
            chatId: chatId,
            messageIndex: maxMessageIndex + 1n,
        }, {
            content: JSON.stringify(chatResponse),
            role: 'assistant',
            chatId: chatId,
            messageIndex: maxMessageIndex + 2n,
        }]);

        res.json({
            chatId: chatId,
            messages: [{
                content: JSON.stringify(chatResponse),
                role: 'assistant',
                messageIndex: Number(maxMessageIndex + 2n),
                mealComponent: chatResponse,
            }]
        });
    });

    app.post('/api/chat/consume', authenticateJWT, async (req, res) => {
        let body: ChatConsumeRequest;
        try {
            body = ChatConsumeRequestSchema.parse(req.body);
        } catch (error) {
            res.status(400);
            return;
        }
        const chatId = body.chatId;

        // Sum totals. To allow updating components we will query in descending order and only sum if the component name
        // has not been seen before.
        const sum = {
            calories: 0,
            fat_g: 0,
            protein_g: 0,
            carbs_g: 0,
        };
        const result = await db.select()
            .from(messageTable)
            .where(eq(messageTable.chatId, chatId))
            .orderBy(desc(messageTable.messageIndex));
        const seen = new Set<string>();

        result.forEach(row => {
            var mealComponent: MealComponent;
            try {
                mealComponent = MealComponentSchema.parse(JSON.parse(row.content));
            } catch {
                return;
            }
            const componentName = mealComponent.user_response.component_metrics.name;
            if (seen.has(componentName)) {
                return;
            }
            seen.add(componentName);
            const metrics = mealComponent.user_response.component_metrics.nutritional_metrics;
            for (const prop in metrics) {
                sum[prop] += metrics[prop];
            }
        });

        await db.insert(consumedTable).values({
            chatId,
            userId: req.user.sub,
            createdAt: body.date,
            timezone: body.timezone,

            mealType: body.mealType,
            mealName: "",

            ...sum
        });

        // Generate meal notes using already deduplicated components
        let mealNotesJson = null;
        try {
            // Extract meal components from the already processed result
            const mealComponents: MealComponent[] = [];
            const mealSeen = new Set<string>();

            result.forEach(row => {
                if (row.role !== 'assistant') return;

                let mealComponent: MealComponent;
                try {
                    mealComponent = MealComponentSchema.parse(JSON.parse(row.content));
                } catch {
                    return;
                }

                const componentName = mealComponent.user_response.component_metrics.name;
                if (!mealSeen.has(componentName)) {
                    mealSeen.add(componentName);
                    mealComponents.push(mealComponent);
                }
            });

            if (mealComponents.length > 0) {
                const mealNotes = await chatMealNotes(mealComponents, sum);
                mealNotesJson = JSON.stringify(mealNotes);

                // Store meal notes in memory table with unique key
                const memoryKey = `meal_notes_${chatId}_${body.mealType}_${body.date.getTime()}`;

                // Include meal_type in the notes structure
                const notesWithMealType = JSON.stringify({
                    ...JSON.parse(mealNotesJson),
                    meal_type: body.mealType
                });

                // Simple insert, exactly like consumed table
                await db.insert(memoryTable).values({
                    userId: req.user.sub,
                    notes: notesWithMealType,
                    createdAt: body.date,
                    timezone: body.timezone
                });
            }
        } catch (error) {
            console.error('Error generating meal notes:', error);
            // Don't fail the consume operation if notes generation fails
        }

        res.json({
            chatId: chatId,
        });
    });

    // Get consumed meals for a date range
    app.get('/api/consumed', authenticateJWT, async (req, res) => {
      try {
        const start = new Date(req.query.startTime as string);
        const end = new Date(req.query.endTime as string);

        const meals = await db.select()
          .from(consumedTable)
          .where(and(
            eq(consumedTable.userId, req.user.sub),
            gte(consumedTable.createdAt, start),
            lte(consumedTable.createdAt, end)
          ));

        res.json(meals);
      } catch (error) {
        console.error('Error querying consumed meals:', error);
        res.status(500).json({ error: 'Failed to query consumed meals' });
      }
    });

    // Reporting
    app.get('/api/nutrition/week', authenticateJWT, async (req, res) => {
        try {
            const startTime = new Date(req.query.startTime as string);
            const endTime = new Date(req.query.endTime as string);

            // Validate dates
            if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
                return res.status(400).json({error: 'Invalid date format'});
            }

            const result = await db.select()
                .from(consumedTable)
                .where(and(
                    eq(consumedTable.userId, req.user.sub),
                    gte(consumedTable.createdAt, startTime),
                    lte(consumedTable.createdAt, endTime)
                ));

            const dailyMetricsByType: Record<string, MealMetricsNumerical[]> = {};
            const dailyTotals: MealMetricsNumerical[] = Array(7).fill(null).map(() => ({
                calories: 0,
                fat_g: 0,
                protein_g: 0,
                carbs_g: 0,
            }));

            result.forEach(row => {
                const dayIndex = Math.floor((row.createdAt.getTime() - startTime.getTime()) / (1000 * 60 * 60 * 24));
                if (dayIndex >= 0 && dayIndex < 7) {
                    const metrics = {
                        calories: row.calories,
                        fat_g: row.fat_g,
                        protein_g: row.protein_g,
                        carbs_g: row.carbs_g,
                    };
                    const mealType = row.mealType;

                    // Initialize arrays for meal type if not exists
                    if (!dailyMetricsByType[mealType]) {
                        dailyMetricsByType[mealType] = Array(7).fill(null).map(() => ({
                            calories: 0,
                            fat_g: 0,
                            protein_g: 0,
                            carbs_g: 0,
                        }));
                    }

                    // Add to meal type totals
                    for (const prop in metrics) {
                        dailyMetricsByType[mealType][dayIndex][prop] += metrics[prop];
                        dailyTotals[dayIndex][prop] += metrics[prop];
                    }
                }
            });

            const dailySum = dailyTotals.reduce((acc, day) => ({
                calories: acc.calories + day.calories,
                fat_g: acc.fat_g + day.fat_g,
                protein_g: acc.protein_g + day.protein_g,
                carbs_g: acc.carbs_g + day.carbs_g
            }), {
                calories: 0,
                fat_g: 0,
                protein_g: 0,
                carbs_g: 0
            });

            const dailyCalories = dailyTotals.map(day => day.calories);

            // Get weight data for the week
            const weights = await db.select()
                .from(weighTable)
                .where(and(
                    eq(weighTable.userId, req.user.sub),
                    gte(weighTable.createdAt, startTime),
                    lte(weighTable.createdAt, endTime)
                ))
                .orderBy(weighTable.createdAt);

            const dailyWeights = Array(7).fill(null);
            weights.forEach(row => {
                const dayIndex = Math.floor((row.createdAt.getTime() - startTime.getTime()) / (1000 * 60 * 60 * 24));
                if (dayIndex >= 0 && dayIndex < 7) {
                    dailyWeights[dayIndex] = row.weight_kg;
                }
            });

            // Get weight data for the week
            const firstWeightRow = await db.select()
                .from(weighTable)
                .where(eq(weighTable.userId, req.user.sub))
                .orderBy(weighTable.createdAt)
                .limit(1);

            const firstWeight = firstWeightRow.length && firstWeightRow[0].weight_kg || 0;

            // Get the first day of nutrition data
            let baselineCalories = 0;
            const firstConsumedRows = await db.select()
                .from(consumedTable)
                .where(and(
                    eq(consumedTable.userId, req.user.sub),
                ))
                .orderBy(consumedTable.createdAt)
                .limit(1);
            if (firstConsumedRows) {
                const firstStartTime = firstConsumedRows[0].createdAt!;
                // Add 20h for now.
                const firstEndTime = new Date(firstStartTime);
                firstEndTime.setHours(firstEndTime.getHours() + 20);

                const firstDayRows = await db.select({
                    caloriesSum: sum(consumedTable.calories)
                })
                    .from(consumedTable)
                    .where(and(
                        eq(consumedTable.userId, req.user.sub),
                        gte(consumedTable.createdAt, firstStartTime),
                        lte(consumedTable.createdAt, firstEndTime)
                    ));
                baselineCalories = Number(firstDayRows[0].caloriesSum);
            }


            const response: NutritionWeekResponse = {
                baselineWeight: firstWeight,
                baselineCalories: baselineCalories,

                startTime: startTime.toISOString(),
                endTime: endTime.toISOString(),
                sum: dailySum,
                dailyCalories,
                dailyMetricsByType,
                dailyTotals,
                dailyWeights
            };
            res.json(response);
        } catch (error) {
            console.error('Error in week API:', error);
            res.status(500).json({error: 'Internal server error'});
        }
    });

    // Weight
    app.post('/api/weigh/new', authenticateJWT, async (req, res) => {
        let body: WeighRequest;
        try {
            body = WeighRequestSchema.parse(req.body);
        } catch (error) {
            res.status(400);
            return;
        }
        const weighRow = await db.insert(weighTable).values({
            userId: req.user.sub,
            createdAt: body.date,
            weight_kg: body.weight_kg,
            timezone: body.timezone
        }).returning();

        res.json({'ok': true});
    });

    // Meal
    app.post('/api/meal/new', authenticateJWT, async (req, res) => {
        let body: MealRequest;
        try {
            body = MealRequestSchema.parse(req.body);
        } catch (error) {
            res.status(400);
            return;
        }

        const memory = await getMemoryByUserId(req.user.sub);
        let response = await chatMealSuggestion(body.mealType, memory);
        res.json(response);
    });

    app.post('/api/snapshot', authenticateJWT, async (req, res) => {
        let body: SnapshotRequest;
        try {
            body = SnapshotRequestSchema.parse(req.body);
        } catch (error) {
            res.status(400).json({ error: 'Invalid request body' });
            return;
        }

        try {
            const response = await chatSnapshot(body.foodItem);
            res.json(response);
        } catch (error) {
            console.error('Snapshot API error:', error);
            res.status(500).json({ error: 'Failed to generate food snapshot' });
        }
    });

    app.post('/api/nutritional-profile', authenticateJWT, async (req, res) => {
        try {
            const requestData = req.body as NutritionalProfileRequest;
            console.log('Nutritional profile request:', requestData);

            const nutritionalProfile = await chatNutritionalProfile(requestData.foodItem);

            const response: NutritionalProfileResponse = nutritionalProfile;
            res.json(response);
        } catch (error) {
            console.error('Error generating nutritional profile:', error);
            res.status(500).json({ error: 'Failed to generate nutritional profile' });
        }
    });

    // Badge explanation endpoint
    app.post('/api/badge-explanation', authenticateJWT, async (req, res) => {
        try {
            const requestData = BadgeExplanationRequestSchema.parse(req.body);
            const explanation = await explainBadge(requestData.foodItem, requestData.badge);
            res.json(explanation);
        } catch (error) {
            console.error('Badge explanation error:', error);
            res.status(500).json({ error: 'Failed to generate badge explanation' });
        }
    });

    // Meal notes endpoint
    app.post('/api/chat/meal-notes', authenticateJWT, async (req, res) => {
        try {
            const requestData = MealNotesRequestSchema.parse(req.body);
            const { chatId } = requestData;

            // Get all messages from the chat
            const messages = await db.select()
                .from(messageTable)
                .where(eq(messageTable.chatId, chatId))
                .orderBy(desc(messageTable.messageIndex));

            // Extract and deduplicate meal components (same logic as consume endpoint)
            const mealComponents: MealComponent[] = [];
            const aggregatedMetrics = {
                calories: 0,
                fat_g: 0,
                protein_g: 0,
                carbs_g: 0,
            };
            const seen = new Set<string>();

            messages.forEach(row => {
                if (row.role !== 'assistant') return;

                let mealComponent: MealComponent;
                try {
                    mealComponent = MealComponentSchema.parse(JSON.parse(row.content));
                } catch {
                    return;
                }

                const componentName = mealComponent.user_response.component_metrics.name;
                if (seen.has(componentName)) {
                    return;
                }
                seen.add(componentName);

                // Add to components array
                mealComponents.push(mealComponent);

                // Add to aggregated metrics
                const metrics = mealComponent.user_response.component_metrics.nutritional_metrics;
                aggregatedMetrics.calories += metrics.calories;
                aggregatedMetrics.fat_g += metrics.fat_g;
                aggregatedMetrics.protein_g += metrics.protein_g;
                aggregatedMetrics.carbs_g += metrics.carbs_g;
            });

            if (mealComponents.length === 0) {
                return res.status(400).json({ error: 'No meal components found in chat' });
            }

            // Generate meal notes using OpenAI
            const mealNotes = await chatMealNotes(mealComponents, aggregatedMetrics);
            
            console.log('Generated meal notes:', JSON.stringify(mealNotes, null, 2));
            res.json(mealNotes);
        } catch (error) {
            console.error('Meal notes error:', error);
            res.status(500).json({ error: 'Failed to generate meal notes' });
        }
    });


    // Add new endpoint to export OpenAI API logs
    app.get('/api/logs/export', (_req, res) => {
        try {
            const logs = exportLogsAsText();
            if (!logs || logs.trim().length === 0) {
                return res.status(404).json({
                    error: 'No logs available',
                    timestamp: new Date().toISOString()
                });
            }
            res.setHeader('Content-Type', 'text/plain');
            res.setHeader('Content-Disposition', 'attachment; filename=openai-logs.txt');
            res.send(logs);
        } catch (error: any) {
            console.error('Export logs error:', error);
            res.status(500).json({
                error: error.message || 'Failed to export logs',
                timestamp: new Date().toISOString()
            });
        }
    });

    app.post('/api/logs/clear', (_req, res) => {
        try {
            clearLogs();
            res.json({success: true});
        } catch (error: any) {
            res.status(500).json({error: error.message});
        }
    });

    // Global error handler
    app.use((err: any, _req: any, res: any, next: any) => {
        console.error('API Error:', err);

        // Don't expose internal error details in production
        const message = process.env.NODE_ENV === 'production'
            ? 'Internal Server Error'
            : err.message;

        res.status(err.status || 500).json({
            status: 'error',
            message,
            timestamp: new Date().toISOString()
        });

        next(err);
    });

    app.get('/api/zod', async (req, res) => {
        res.json(zodToJsonSchema(MealComponentSchema));
    });

    // Add endpoint to query weights for a specific date range
    app.get('/api/weights', authenticateJWT, async (req, res) => {
      try {
        const start = new Date(req.query.startTime as string);
        const end = new Date(req.query.endTime as string);

        const weights = await db.select()
          .from(weighTable)
          .where(and(
            eq(weighTable.userId, req.user.sub),
            gte(weighTable.createdAt, start),
            lte(weighTable.createdAt, end)
          ));

        res.json(weights);
      } catch (error) {
        console.error('Error querying weights:', error);
        res.status(500).json({ error: 'Failed to query weights' });
      }
    });

    // Add the transcribe endpoint
    app.post('/api/transcribe', (req, res, next) => {
        console.log('Raw transcription request received:', {
            method: req.method,
            path: req.path,
            headers: req.headers,
            contentType: req.headers['content-type'],
            contentLength: req.headers['content-length']
        });
        next();
    }, upload.single('audio'), async (req, res) => {
        try {
            console.log('Transcription request received after multer');
            const audioFile = req.file;
            if (!audioFile) {
                console.log('No audio file in request');
                return res.status(400).json({ error: 'No audio file provided' });
            }
            console.log('Audio file received, size:', audioFile.buffer.length, 'bytes');

            // Save audio file temporarily
            const tempPath = path.join(__dirname, 'temp.webm');
            await fs.promises.writeFile(tempPath, audioFile.buffer);
            console.log('Saved temp WebM file:', tempPath);

            // Convert to mp3 using ffmpeg
            const outputPath = path.join(__dirname, 'temp.mp3');
            console.log('Starting FFmpeg conversion');
            await new Promise((resolve, reject) => {
                const process = spawn(ffmpeg.path, [
                    '-y',  // Force overwrite without prompting
                    '-i', tempPath,
                    '-vn',
                    '-acodec', 'libmp3lame',
                    '-ac', '1',
                    '-ar', '16000',
                    '-f', 'mp3',
                    outputPath
                ]);

                process.stderr.on('data', (data) => {
                    console.log('FFmpeg:', data.toString());
                });

                process.on('close', (code) => {
                    console.log('FFmpeg conversion completed with code:', code);
                    resolve(code);
                });
                process.on('error', (err) => {
                    console.error('FFmpeg error:', err);
                    reject(err);
                });
            });

            console.log('Verifying MP3 file before OpenAI transcription...');
            const stats = fs.statSync(outputPath);
            console.log('MP3 file details:', {
                size: stats.size,
                path: outputPath,
                exists: fs.existsSync(outputPath)
            });

            console.log('Creating read stream for OpenAI transcription...');
            const audioStream = fs.createReadStream(outputPath);

            console.log('Starting OpenAI transcription...');
            const transcript = await openai.audio.transcriptions.create({
                file: audioStream,
                model: "whisper-1",
                language: "en",
                prompt: "Convert this audio to text. The audio may contain descriptions of meals, food items and quantities.",
            }).catch(err => {
                console.error('OpenAI transcription error:', err);
                throw err;
            });

            console.log('Transcription completed successfully:', {
                text: transcript.text,
                textLength: transcript.text.length
            });

            // Cleanup temporary files
            fs.unlinkSync(tempPath);
            fs.unlinkSync(outputPath);

            res.json({ text: transcript.text });
        } catch (error) {
            console.error('Transcription error:', error);
            res.status(500).json({ error: 'Transcription failed' });
        }
    });
}

import {exportLogsAsText, clearLogs} from "./lib/logs";