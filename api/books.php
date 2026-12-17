<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/auth.php';

function getAllBooks(PDO $pdo): array
{
    return $pdo->query("SELECT * FROM books ORDER BY id DESC")->fetchAll();
}

function getBorrowedBooks(PDO $pdo): array
{
    $sql = "
        SELECT
            br.id AS record_id,
            br.borrow_date,
            br.status AS borrow_status,
            b.id AS book_id,
            b.title,
            b.isbn,
            u.id AS borrower_id,
            u.fullname AS borrower_name,
            u.email AS borrower_email,
            p.fullname AS processed_by_name
        FROM borrow_records br
        JOIN books b ON br.book_id = b.id
        JOIN users u ON br.user_id = u.id
        LEFT JOIN users p ON br.processed_by = p.id
        WHERE br.status = 'borrowed'
        ORDER BY br.borrow_date DESC
    ";
    return $pdo->query($sql)->fetchAll();
}

function addBook(PDO $pdo, string $title, string $author, string $isbn): array
{
    requireRole(['staff', 'admin']);

    $title = trim($title);
    $author = trim($author);
    $isbn = trim($isbn);

    if ($title === '' || $author === '' || $isbn === '') {
        return ['ok' => false, 'message' => 'กรุณากรอกชื่อหนังสือ ผู้แต่ง และ ISBN ให้ครบ'];
    }

    try {
        $stmt = $pdo->prepare("
            INSERT INTO books (title, author, isbn, status)
            VALUES (:title, :author, :isbn, 'available')
        ");
        $stmt->execute([
            ':title' => $title,
            ':author' => $author,
            ':isbn' => $isbn,
        ]);
        return ['ok' => true, 'message' => 'เพิ่มรายการหนังสือเรียบร้อย'];
    } catch (PDOException $e) {
        return ['ok' => false, 'message' => 'ไม่สามารถเพิ่มหนังสือได้ (ISBN อาจซ้ำ)'];
    }
}

function getAllUsers(PDO $pdo): array
{
    requireRole(['admin']);
    return $pdo->query("SELECT id, fullname, email, role, created_at FROM users ORDER BY id ASC")->fetchAll();
}