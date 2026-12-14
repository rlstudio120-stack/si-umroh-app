// js/config/upload.js

const DOMAINESIA_API_URL = "https://app.enkaimronmandiri.com/api/upload.php";
const DOMAINESIA_API_KEY = "ENKA_MANDIRI_2026_SECURE"; // Harus sama persis dengan $SECRET_KEY di upload.php

/**
 * Kompres gambar otomatis di browser sebelum dikirim ke server.
 * Jika PNG (seperti Logo/TTD) atau PDF, lewati konversi JPG agar transparansi tetap terjaga.
 */
function kompresGambarSebelumUpload(file) {
    return new Promise((resolve, reject) => {
        // Lewati kompresi jika PDF atau PNG (agar background transparan Logo/TTD tidak hilang)
        if (file.type === 'application/pdf' || file.type === 'image/png' || !file.type.startsWith('image/')) {
            resolve(file);
            return;
        }

        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 1200;
                let width = img.width;
                let height = img.height;

                if (width > MAX_WIDTH) {
                    height = Math.round((height * MAX_WIDTH) / width);
                    width = MAX_WIDTH;
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob((blob) => {
                    if (!blob) {
                        resolve(file);
                        return;
                    }
                    const namaBaru = file.name.replace(/\.[^/.]+$/, "") + ".jpg";
                    const compressedFile = new File([blob], namaBaru, {
                        type: 'image/jpeg',
                        lastModified: Date.now()
                    });
                    resolve(compressedFile);
                }, 'image/jpeg', 0.8);
            };
            img.onerror = (err) => reject(err);
        };
        reader.onerror = (err) => reject(err);
    });
}

/**
 * Fungsi Utama Upload ke Server DomaiNesia
 */
async function uploadKeDomaiNesia(file, kategori = 'dokumen') {
    if (!file) return "";

    const fileSiapKirim = await kompresGambarSebelumUpload(file);

    const formData = new FormData();
    formData.append('file', fileSiapKirim);
    formData.append('kategori', kategori);

    const response = await fetch(DOMAINESIA_API_URL, {
        method: 'POST',
        headers: {
            'X-API-KEY': DOMAINESIA_API_KEY
        },
        body: formData
    });

    const result = await response.json();

    if (!response.ok || result.status !== 'success') {
        throw new Error(result.message || 'Gagal mengunggah berkas ke server DomaiNesia.');
    }

    return result.url;
}