import pygame
import random

# Inisialisasi Pygame
pygame.init()

# Pengaturan Layar
lebar_layar = 800
tinggi_layar = 600
layar = pygame.display.set_mode((lebar_layar, tinggi_layar))
pygame.display.set_caption("Game Sederhana")

# Warna
PUTIH = (255, 255, 255)
HITAM = (0, 0, 0)
MERAH = (255, 0, 0)
BIRU = (0, 0, 255)

# Karakter Pemain
pemain_lebar = 50
pemain_tinggi = 50
pemain_x = lebar_layar // 2 - pemain_lebar // 2
pemain_y = tinggi_layar - pemain_tinggi - 10
pemain_kecepatan = 5

# Musuh
musuh_lebar = 50
musuh_tinggi = 50
musuh_kecepatan = 3
musuh_list = []

def buat_musuh():
    musuh_x = random.randint(0, lebar_layar - musuh_lebar)
    musuh_y = -musuh_tinggi
    musuh_list.append(pygame.Rect(musuh_x, musuh_y, musuh_lebar, musuh_tinggi))

# Skor
skor = 0
font = pygame.font.Font(None, 36)

def tampilkan_skor():
    teks_skor = font.render(f"Skor: {skor}", True, HITAM)
    layar.blit(teks_skor, (10, 10))

# Loop Utama Game
berjalan = True
clock = pygame.time.Clock()

# Event untuk membuat musuh baru secara berkala
pygame.time.set_timer(pygame.USEREVENT, 1000)

while berjalan:
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            berjalan = False
        if event.type == pygame.USEREVENT:
            buat_musuh()
    
    # Gerakan Pemain
    keys = pygame.key.get_pressed()
    if keys[pygame.K_LEFT] and pemain_x > 0:
        pemain_x -= pemain_kecepatan
    if keys[pygame.K_RIGHT] and pemain_x < lebar_layar - pemain_lebar:
        pemain_x += pemain_kecepatan
    
    # Pergerakan Musuh
    for musuh in musuh_list:
        musuh.y += musuh_kecepatan
    
    # Menghapus musuh yang keluar layar dan menambah skor
    musuh_list = [musuh for musuh in musuh_list if musuh.y < tinggi_layar]
    
    # Deteksi Tabrakan
    pemain_rect = pygame.Rect(pemain_x, pemain_y, pemain_lebar, pemain_tinggi)
    for musuh in musuh_list:
        if pemain_rect.colliderect(musuh):
            print("Game Over!")
            berjalan = False
    
    # Menambah skor setiap beberapa detik
    skor += 1
    
    # Menggambar di Layar
    layar.fill(PUTIH)
    pygame.draw.rect(layar, BIRU, pemain_rect)
    for musuh in musuh_list:
        pygame.draw.rect(layar, MERAH, musuh)
    
    tampilkan_skor()
    
    pygame.display.flip()
    
    # Mengatur kecepatan frame
    clock.tick(60)

pygame.quit()