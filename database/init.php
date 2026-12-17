<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/db.php';

function initDatabase(PDO $pdo): void
{
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fullname TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'staff', 'admin')),
            created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
        );
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS books (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            author TEXT NOT NULL,
            isbn TEXT NOT NULL UNIQUE,
            status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'borrowed')),
            created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
        );
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS borrow_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            book_id INTEGER NOT NULL,
            processed_by INTEGER NULL,
            borrow_date TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
            return_date TEXT NULL,
            status TEXT NOT NULL DEFAULT 'borrowed' CHECK (status IN ('borrowed', 'returned')),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
            FOREIGN KEY (processed_by) REFERENCES users(id) ON DELETE SET NULL
        );
    ");

    seedSampleData($pdo);
}

function seedSampleData(PDO $pdo): void
{
    if ((int) $pdo->query("SELECT COUNT(*) FROM users")->fetchColumn() === 0) {
        $stmt = $pdo->prepare("
            INSERT INTO users (fullname, email, password_hash, role)
            VALUES (:fullname, :email, :password_hash, :role)
        ");
        foreach ([
            ['สมชาย ใจดี', 'user1@example.com', password_hash('123456', PASSWORD_DEFAULT), 'user'],
            ['สมหญิง รักเรียน', 'user2@example.com', password_hash('123456', PASSWORD_DEFAULT), 'user'],
            ['วิชัย บริการ', 'staff@example.com', password_hash('123456', PASSWORD_DEFAULT), 'staff'],
            ['ผู้ดูแลระบบ หลัก', 'admin@example.com', password_hash('123456', PASSWORD_DEFAULT), 'admin'],
        ] as $u) {
            $stmt->execute([
                ':fullname' => $u[0],
                ':email' => $u[1],
                ':password_hash' => $u[2],
                ':role' => $u[3],
            ]);
        }
    }

    if ((int) $pdo->query("SELECT COUNT(*) FROM books")->fetchColumn() === 0) {
        $stmt = $pdo->prepare("
            INSERT INTO books (title, author, isbn, status)
            VALUES (:title, :author, :isbn, :status)
        ");
        foreach ([
            ['พื้นฐานการเขียนโปรแกรม PHP', 'อ.กิตติพงษ์', '978-616-001-001', 'available'],
            ['การออกแบบฐานข้อมูล SQLite', 'อ.นภาภรณ์', '978-616-001-002', 'borrowed'],
            ['พัฒนาแอปพลิเคชันบนมือถือ', 'อ.ธนากร', '978-616-001-003', 'available'],
            ['โครงสร้างข้อมูลและอัลกอริทึม', 'อ.พิมพ์ชนก', '978-616-001-004', 'available'],
        ] as $b) {
            $stmt->execute([
                ':title' => $b[0],
                ':author' => $b[1],
                ':isbn' => $b[2],
                ':status' => $b[3],
            ]);
        }
    }

    if ((int) $pdo->query("SELECT COUNT(*) FROM borrow_records")->fetchColumn() === 0) {
        $stmt = $pdo->prepare("
            INSERT INTO borrow_records (user_id, book_id, processed_by, borrow_date, return_date, status)
            VALUES (:user_id, :book_id, :processed_by, :borrow_date, :return_date, :status)
        ");
        foreach ([
            [1, 1, 3, '2026-12-01 09:30:00', '2026-12-05 14:10:00', 'returned'],
            [2, 3, 3, '2026-12-03 11:00:00', '2026-12-07 16:00:00', 'returned'],
            [1, 2, 3, '2026-12-15 10:15:00', null, 'borrowed'],
        ] as $r) {
            $stmt->execute([
                ':user_id' => $r[0],
                ':book_id' => $r[1],
                ':processed_by' => $r[2],
                ':borrow_date' => $r[3],
                ':return_date' => $r[4],
                ':status' => $r[5],
            ]);
        }
    }
}

initDatabase(getDB());