<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/auth.php';

function borrowBook(PDO $pdo, int $bookId, ?int $targetUserId = null): array
{
    $actor = requireLogin();
    $borrowerId = ($targetUserId && in_array($actor['role'], ['staff', 'admin'], true))
        ? $targetUserId
        : (int) $actor['id'];
    $processedBy = in_array($actor['role'], ['staff', 'admin'], true) ? (int) $actor['id'] : null;

    if ($bookId <= 0) {
        return ['ok' => false, 'message' => 'เลือกรายการหนังสือไม่ถูกต้อง'];
    }

    try {
        $pdo->beginTransaction();

        $checkBook = $pdo->prepare("SELECT id, title, status FROM books WHERE id = :id");
        $checkBook->execute([':id' => $bookId]);
        $book = $checkBook->fetch();

        if (!$book) {
            $pdo->rollBack();
            return ['ok' => false, 'message' => 'ไม่พบหนังสือเล่มนี้'];
        }

        if ($book['status'] !== 'available') {
            $pdo->rollBack();
            return ['ok' => false, 'message' => 'หนังสือถูกยืมไปแล้ว ไม่สามารถยืมซ้ำได้'];
        }

        $insertRecord = $pdo->prepare("
            INSERT INTO borrow_records (user_id, book_id, processed_by, borrow_date, status)
            VALUES (:user_id, :book_id, :processed_by, datetime('now', 'localtime'), 'borrowed')
        ");
        $insertRecord->execute([
            ':user_id' => $borrowerId,
            ':book_id' => $bookId,
            ':processed_by' => $processedBy,
        ]);

        $updateBook = $pdo->prepare("UPDATE books SET status = 'borrowed' WHERE id = :id");
        $updateBook->execute([':id' => $bookId]);

        $pdo->commit();
        return ['ok' => true, 'message' => 'ยืมหนังสือ "' . $book['title'] . '" สำเร็จ'];
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        return ['ok' => false, 'message' => 'เกิดข้อผิดพลาดในการยืมหนังสือ'];
    }
}

function returnBook(PDO $pdo, int $bookId): array
{
    $actor = requireLogin();

    if ($bookId <= 0) {
        return ['ok' => false, 'message' => 'เลือกรายการหนังสือไม่ถูกต้อง'];
    }

    try {
        $pdo->beginTransaction();

        $findRecord = $pdo->prepare("
            SELECT id, user_id, book_id
            FROM borrow_records
            WHERE book_id = :book_id AND status = 'borrowed'
            ORDER BY id DESC LIMIT 1
        ");
        $findRecord->execute([':book_id' => $bookId]);
        $record = $findRecord->fetch();

        if (!$record) {
            $pdo->rollBack();
            return ['ok' => false, 'message' => 'ไม่พบรายการยืมที่ค้างคืนสำหรับหนังสือเล่มนี้'];
        }

        $isStaffOrAdmin = in_array($actor['role'], ['staff', 'admin'], true);
        if (!$isStaffOrAdmin && (int) $record['user_id'] !== (int) $actor['id']) {
            $pdo->rollBack();
            return ['ok' => false, 'message' => 'คุณไม่ได้เป็นผู้ยืมหนังสือเล่มนี้'];
        }

        $processedBy = $isStaffOrAdmin ? (int) $actor['id'] : null;

        $updateRecord = $pdo->prepare("
            UPDATE borrow_records
            SET status = 'returned',
                return_date = datetime('now', 'localtime'),
                processed_by = COALESCE(:processed_by, processed_by)
            WHERE id = :id
        ");
        $updateRecord->execute([
            ':processed_by' => $processedBy,
            ':id' => $record['id'],
        ]);

        $updateBook = $pdo->prepare("UPDATE books SET status = 'available' WHERE id = :id");
        $updateBook->execute([':id' => $bookId]);

        $pdo->commit();
        return ['ok' => true, 'message' => 'คืนหนังสือเรียบร้อยแล้ว'];
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        return ['ok' => false, 'message' => 'เกิดข้อผิดพลาดในการคืนหนังสือ'];
    }
}

function getBorrowHistory(PDO $pdo): array
{
    $user = requireLogin();
    $isStaffOrAdmin = in_array($user['role'], ['staff', 'admin'], true);

    $sql = "
        SELECT
            br.id,
            br.borrow_date,
            br.return_date,
            br.status,
            b.title,
            b.isbn,
            u.fullname AS borrower_name,
            p.fullname AS processed_by_name
        FROM borrow_records br
        JOIN books b ON br.book_id = b.id
        JOIN users u ON br.user_id = u.id
        LEFT JOIN users p ON br.processed_by = p.id
    ";

    if (!$isStaffOrAdmin) {
        $sql .= " WHERE br.user_id = :uid ORDER BY br.id DESC";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':uid' => $user['id']]);
        return $stmt->fetchAll();
    }

    $sql .= " ORDER BY br.id DESC";
    return $pdo->query($sql)->fetchAll();
}