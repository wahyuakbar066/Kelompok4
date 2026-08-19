export const metadata = {
  title: 'Tentang',
  description: 'Tentang website Rasa Sulsel — resep makanan khas Sulawesi Selatan.',
};

export default function TentangPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-display text-3xl font-bold text-cocoa-900">
        Tentang Rasa Sulsel
      </h1>
      <div className="mt-6 space-y-4 text-cocoa-800">
        <p>
          <strong>Rasa Sulsel</strong> adalah website kumpulan resep makanan
          khas Sulawesi Selatan — dari hidangan berkuah legendaris seperti
          Coto Makassar, Sop Konro, dan Pallubasa; makanan pokok sagu seperti
          Kapurung dan Sinole dari Tanah Luwu; hingga kue-kue adat Bugis-
          Makassar seperti Barongko, Cucuru Bayao, dan Bannang-Bannang.
        </p>
        <p>
          Setiap resep dilengkapi bahan, langkah memasak, informasi gizi,
          peralatan, tips, sejarah, variasi, perkiraan biaya, cara
          penyimpanan, dan video YouTube (bila tersedia) yang dapat diputar
          langsung di halaman detail.
        </p>
        <p>
          Website ini dibangun sebagai proyek pembelajaran dengan Next.js,
          React, Tailwind CSS, Node.js (Express), dan MongoDB (Mongoose)
          yang menerapkan konsep <em>NoSQL nested document</em>: seluruh
          informasi satu makanan tersimpan dalam satu dokumen MongoDB.
        </p>
        <p className="rounded-xl bg-orange-50 p-4 text-sm text-orange-800">
          Catatan: gambar makanan saat ini berupa ilustrasi placeholder,
          bukan foto asli. Data video hanya diisi jika tautan YouTube dapat
          diverifikasi — tidak ada tautan yang dikarang.
        </p>
      </div>
    </div>
  );
}
