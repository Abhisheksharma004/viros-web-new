import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const [rows]: any = await pool.query('SELECT * FROM legal_content LIMIT 1');

        if (Array.isArray(rows) && rows.length > 0) {
            return NextResponse.json(rows[0]);
        }
        return NextResponse.json({});
    } catch (error) {
        console.error('Error fetching legal content:', error);
        return NextResponse.json({ error: 'Failed to fetch content' }, { status: 500 });
    }
}

export async function PUT(request: Request) {
    try {
        const body = await request.json();

        const [rows]: any = await pool.query('SELECT id FROM legal_content LIMIT 1');

        if (Array.isArray(rows) && rows.length > 0) {
            await pool.query(
                'UPDATE legal_content SET privacy_policy = ?, terms_of_service = ? WHERE id = ?',
                [body.privacy_policy ?? '', body.terms_of_service ?? '', rows[0].id]
            );
        } else {
            await pool.query(
                'INSERT INTO legal_content (privacy_policy, terms_of_service) VALUES (?, ?)',
                [body.privacy_policy ?? '', body.terms_of_service ?? '']
            );
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error updating legal content:', error);
        return NextResponse.json({ error: 'Failed to update content' }, { status: 500 });
    }
}
