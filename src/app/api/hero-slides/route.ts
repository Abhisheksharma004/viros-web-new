import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET() {
    try {
        const [rows]: any = await pool.query('SELECT * FROM hero_slides ORDER BY display_order ASC');
        return NextResponse.json(rows);
    } catch (error: any) {
        console.error('Error fetching hero slides:', error);
        return NextResponse.json(
            { message: 'Internal server error', error: error.message },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const { title, subtitle, description, image, media_type, video_url, cta, cta_link, cta_secondary, cta_secondary_link, display_order, is_active } = await request.json();

        if (!title || !subtitle || !description || !image) {
            return NextResponse.json(
                { message: 'Required fields are missing' },
                { status: 400 }
            );
        }

        // Validate video URL if media type is video
        if (media_type === 'video' && !video_url) {
            return NextResponse.json(
                { message: 'Video URL is required when media type is video' },
                { status: 400 }
            );
        }

        const [result]: any = await pool.query(
            'INSERT INTO hero_slides (title, subtitle, description, image, media_type, video_url, cta, cta_link, cta_secondary, cta_secondary_link, display_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
                title, 
                subtitle, 
                description, 
                image, 
                media_type || 'image',
                video_url || null,
                cta, 
                cta_link || '/products',
                cta_secondary, 
                cta_secondary_link || '/contact',
                display_order || 0, 
                is_active ?? true
            ]
        );

        return NextResponse.json(
            { message: 'Slide created successfully', id: result.insertId },
            { status: 201 }
        );
    } catch (error: any) {
        console.error('Error creating hero slide:', error);
        return NextResponse.json(
            { message: 'Internal server error', error: error.message },
            { status: 500 }
        );
    }
}
