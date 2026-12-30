import type { ResultSetHeader, RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { IST_TIMEZONE, todayDateOnly, toDateOnlyString } from "@/lib/dateOnly";

const TABLE = "daily_thoughts";

export type DailyThoughtApi = {
    id: number;
    quote: string;
    author: string;
    category: string;
    pinnedDate: string | null;
    isActive: boolean;
    date: string;
};

type DailyThoughtRow = RowDataPacket & {
    id: number;
    quote: string;
    author: string;
    category: string;
    pinned_date: Date | string | null;
    is_active: number;
};

const SEED_THOUGHTS: Array<{ quote: string; author: string; category: string }> = [
    { quote: "Excellence is not a singular act, but a habit built through consistent daily effort.", author: "Aristotle", category: "Excellence" },
    { quote: "Great things in business are never done by one person; they are done by a team of people.", author: "Steve Jobs", category: "Teamwork" },
    { quote: "Quality means doing it right when no one is looking.", author: "Henry Ford", category: "Integrity" },
    { quote: "The secret of getting ahead is getting started.", author: "Mark Twain", category: "Action" },
    { quote: "Precision and reliability turn everyday service into lasting trust.", author: "VIROS Desk", category: "Service" },
    { quote: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier", category: "Consistency" },
    { quote: "Alone we can do so little; together we can do so much.", author: "Helen Keller", category: "Collaboration" },
    { quote: "Innovation distinguishes between a leader and a follower.", author: "Steve Jobs", category: "Innovation" },
    { quote: "Your most unhappy customers are your greatest source of learning.", author: "Bill Gates", category: "Customer Focus" },
    { quote: "Focus on being productive instead of busy.", author: "Tim Ferriss", category: "Productivity" },
    { quote: "A goal without a plan is just a wish.", author: "Antoine de Saint-Exupéry", category: "Planning" },
    { quote: "Well done is better than well said.", author: "Benjamin Franklin", category: "Execution" },
    { quote: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson", category: "Persistence" },
    { quote: "Opportunities don't happen. You create them.", author: "Chris Grosser", category: "Growth" },
    { quote: "Discipline is the bridge between goals and accomplishment.", author: "Jim Rohn", category: "Discipline" },
    { quote: "Every problem is a gift—without problems we would not grow.", author: "Tony Robbins", category: "Mindset" },
    { quote: "Simplicity is about subtracting the obvious and adding the meaningful.", author: "John Maeda", category: "Craft" },
    { quote: "Trust is built in drops and lost in buckets; protect it in every interaction.", author: "VIROS Desk", category: "Trust" },
    { quote: "Take care of your employees, and they will take care of your business.", author: "Richard Branson", category: "Culture" },
    { quote: "It always seems impossible until it is done.", author: "Nelson Mandela", category: "Resilience" },
    { quote: "Continuous improvement is better than delayed perfection.", author: "Mark Twain", category: "Progress" },
    { quote: "Strive not to be a success, but rather to be of value.", author: "Albert Einstein", category: "Value" },
    { quote: "Do what you can, with what you have, where you are.", author: "Theodore Roosevelt", category: "Initiative" },
    { quote: "Ownership turns a task into a mission.", author: "VIROS Desk", category: "Ownership" },
    { quote: "Details make perfection, and perfection is not a detail.", author: "Leonardo da Vinci", category: "Quality" },
    { quote: "Success usually comes to those who are too busy to be looking for it.", author: "Henry David Thoreau", category: "Focus" },
    { quote: "Clarity precedes mastery.", author: "Robin Sharma", category: "Clarity" },
    { quote: "Small daily improvements over time lead to stunning results.", author: "Robin Sharma", category: "Growth" },
    { quote: "Serve every client as if your reputation depends on that single ticket.", author: "VIROS Desk", category: "Service" },
    { quote: "Leadership is not about being in charge; it is about taking care of those in your charge.", author: "Simon Sinek", category: "Leadership" },
];

let ensurePromise: Promise<void> | null = null;

export async function ensureDailyThoughtsTable() {
    if (ensurePromise) return ensurePromise;
    ensurePromise = (async () => {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS ${TABLE} (
                id INT AUTO_INCREMENT PRIMARY KEY,
                quote TEXT NOT NULL,
                author VARCHAR(160) NOT NULL DEFAULT 'VIROS Desk',
                category VARCHAR(80) NOT NULL DEFAULT 'Inspiration',
                pinned_date DATE NULL,
                is_active TINYINT(1) NOT NULL DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_dt_pinned (pinned_date),
                INDEX idx_dt_active (is_active)
            )
        `);

        const [countRows] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS c FROM ${TABLE}`);
        const count = Number(countRows[0]?.c ?? 0);
        if (count === 0) {
            const values = SEED_THOUGHTS.map((t) => [t.quote, t.author, t.category, 1]);
            await pool.query(
                `INSERT INTO ${TABLE} (quote, author, category, is_active) VALUES ?`,
                [values],
            );
        }
    })().catch((err) => {
        ensurePromise = null;
        throw err;
    });
    return ensurePromise;
}

function dayNumberFromIso(isoDate: string): number {
    const [y, m, d] = isoDate.split("-").map(Number);
    if (!y || !m || !d) return 0;
    return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

function mapRow(row: DailyThoughtRow, dateIso: string): DailyThoughtApi {
    return {
        id: row.id,
        quote: String(row.quote ?? "").trim(),
        author: String(row.author ?? "").trim() || "VIROS Desk",
        category: String(row.category ?? "").trim() || "Inspiration",
        pinnedDate: row.pinned_date ? toDateOnlyString(row.pinned_date) : null,
        isActive: Number(row.is_active ?? 1) === 1,
        date: dateIso,
    };
}

export async function getDailyThought(): Promise<DailyThoughtApi> {
    const todayIso = todayDateOnly(IST_TIMEZONE);
    try {
        await ensureDailyThoughtsTable();

        const [pinned] = await pool.query<DailyThoughtRow[]>(
            `SELECT * FROM ${TABLE} WHERE is_active = 1 AND pinned_date = ? ORDER BY id DESC LIMIT 1`,
            [todayIso],
        );
        if (pinned[0]) {
            return mapRow(pinned[0], todayIso);
        }

        const [activeRows] = await pool.query<DailyThoughtRow[]>(
            `SELECT * FROM ${TABLE} WHERE is_active = 1 ORDER BY id ASC`,
        );
        if (activeRows.length > 0) {
            const idx = Math.abs(dayNumberFromIso(todayIso)) % activeRows.length;
            return mapRow(activeRows[idx], todayIso);
        }
    } catch (error) {
        console.error("Error loading daily thought:", error);
    }

    const fallback = SEED_THOUGHTS[Math.abs(dayNumberFromIso(todayIso)) % SEED_THOUGHTS.length];
    return {
        id: 0,
        quote: fallback.quote,
        author: fallback.author,
        category: fallback.category,
        pinnedDate: null,
        isActive: true,
        date: todayIso,
    };
}

export async function addDailyThought(input: {
    quote: string;
    author?: string;
    category?: string;
    pinnedDate?: string | null;
}): Promise<DailyThoughtApi> {
    await ensureDailyThoughtsTable();
    const quote = input.quote.trim();
    if (quote.length < 5) throw new Error("Thought must be at least 5 characters.");
    const author = (input.author ?? "").trim() || "VIROS Desk";
    const category = (input.category ?? "").trim() || "Inspiration";
    const pinnedDate =
        input.pinnedDate && /^\d{4}-\d{2}-\d{2}$/.test(input.pinnedDate.trim())
            ? input.pinnedDate.trim()
            : null;

    const [res] = await pool.query<ResultSetHeader>(
        `INSERT INTO ${TABLE} (quote, author, category, pinned_date, is_active) VALUES (?, ?, ?, ?, 1)`,
        [quote, author, category, pinnedDate],
    );

    const [rows] = await pool.query<DailyThoughtRow[]>(
        `SELECT * FROM ${TABLE} WHERE id = ? LIMIT 1`,
        [res.insertId],
    );
    return mapRow(rows[0], todayDateOnly(IST_TIMEZONE));
}

export async function listAllDailyThoughts(): Promise<DailyThoughtApi[]> {
    await ensureDailyThoughtsTable();
    const todayIso = todayDateOnly(IST_TIMEZONE);
    const [rows] = await pool.query<DailyThoughtRow[]>(
        `SELECT * FROM ${TABLE} ORDER BY (pinned_date = ?) DESC, id DESC`,
        [todayIso],
    );
    return rows.map((row) => mapRow(row, todayIso));
}

export async function updateDailyThought(
    id: number,
    input: { isActive?: boolean; pinnedDate?: string | null },
): Promise<void> {
    await ensureDailyThoughtsTable();
    const updates: string[] = [];
    const params: (string | number | null)[] = [];

    if (typeof input.isActive === "boolean") {
        updates.push("is_active = ?");
        params.push(input.isActive ? 1 : 0);
    }
    if (input.pinnedDate !== undefined) {
        const val =
            input.pinnedDate && /^\d{4}-\d{2}-\d{2}$/.test(input.pinnedDate.trim())
                ? input.pinnedDate.trim()
                : null;
        updates.push("pinned_date = ?");
        params.push(val);
    }
    if (updates.length === 0) return;

    await pool.query(`UPDATE ${TABLE} SET ${updates.join(", ")} WHERE id = ?`, [...params, id]);
}

export async function deleteDailyThought(id: number): Promise<void> {
    await ensureDailyThoughtsTable();
    await pool.query(`DELETE FROM ${TABLE} WHERE id = ?`, [id]);
}
