import { NextResponse } from 'next/server';
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';

// Path to Python backend logs directory
const LOGS_DIR = join(process.cwd(), '..', '..', '..', 'BackEnd', 'agent-starter-python', 'logs');

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId');

    // If sessionId is provided, return that specific session
    if (sessionId) {
      const logFile = join(LOGS_DIR, `${sessionId}.json`);
      try {
        const content = await readFile(logFile, 'utf-8');
        const data = JSON.parse(content);
        return NextResponse.json(data);
      } catch (error) {
        return NextResponse.json(
          { error: 'Session not found' },
          { status: 404 }
        );
      }
    }

    // Otherwise, return all sessions
    try {
      const files = await readdir(LOGS_DIR);
      const jsonFiles = files.filter((file) => file.endsWith('.json'));

      const sessions = await Promise.all(
        jsonFiles.map(async (file) => {
          const filePath = join(LOGS_DIR, file);
          const content = await readFile(filePath, 'utf-8');
          return JSON.parse(content);
        })
      );

      // Sort by start time, newest first
      sessions.sort((a, b) => {
        const timeA = new Date(a.start_time).getTime();
        const timeB = new Date(b.start_time).getTime();
        return timeB - timeA;
      });

      return NextResponse.json(sessions);
    } catch (error) {
      console.error('Error reading logs directory:', error);
      return NextResponse.json([]);
    }
  } catch (error) {
    console.error('Error in conversation-logs API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
