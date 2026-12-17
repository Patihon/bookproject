<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/db.php';

function currentUser(): ?array
{
    return $_SESSION['user'] ?? null;
}

function requireLogin(): array
{
    $user = currentUser();
    if (!$user) {
        http_response_code(401);
        echo json_encode(['error' => 'กรุณาเข้าสู่ระบบก่อน']);
        exit;
    }
    return $user;
}

function requireRole(array $allowedRoles): array
{
    $user = requireLogin();
    if (!in_array($user['role'], $allowedRoles, true)) {
        http_response_code(403);
        echo json_encode(['error' => 'ไม่มีสิทธิ์เข้าถึงส่วนนี้']);
        exit;
    }
    return $user;
}

function registerUser(PDO $pdo, string $fullname, string $email, string $password, string $role = 'user'): array
{
    $fullname = trim($fullname);
    $email = strtolower(trim($email));
    $role = in_array($role, ['user', 'staff', 'admin'], true) ? $role : 'user';

    if ($fullname === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 6) {
        return ['ok' => false, 'message' => 'กรอกข้อมูลให้ครบ อีเมลถูกต้อง และรหัสผ่านอย่างน้อย 6 ตัวอักษร'];
    }

    $check = $pdo->prepare("SELECT id FROM users WHERE email = :email");
    $check->execute([':email' => $email]);
    if ($check->fetch()) {
        return ['ok' => false, 'message' => 'อีเมลนี้ถูกใช้งานแล้ว'];
    }

    $stmt = $pdo->prepare("
        INSERT INTO users (fullname, email, password_hash, role)
        VALUES (:fullname, :email, :password_hash, :role)
    ");
    $stmt->execute([
        ':fullname' => $fullname,
        ':email' => $email,
        ':password_hash' => password_hash($password, PASSWORD_DEFAULT),
        ':role' => $role,
    ]);

    return ['ok' => true, 'message' => 'สมัครสมาชิกสำเร็จ'];
}

function loginUser(PDO $pdo, string $email, string $password): array
{
    $email = strtolower(trim($email));
    $stmt = $pdo->prepare("SELECT id, fullname, email, password_hash, role FROM users WHERE email = :email");
    $stmt->execute([':email' => $email]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        return ['ok' => false, 'message' => 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'];
    }

    unset($user['password_hash']);
    $_SESSION['user'] = $user;

    return ['ok' => true, 'message' => 'เข้าสู่ระบบสำเร็จ', 'user' => $user];
}

function logoutUser(): void
{
    $_SESSION = [];
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_destroy();
    }
}