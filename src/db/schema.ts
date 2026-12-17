import { mysqlTable, varchar, date, int, datetime, longtext, mysqlEnum, double, decimal, unique, char, text, index, smallint, time, mediumtext, tinytext, timestamp, mysqlView, tinyint, mediumint } from "drizzle-orm/mysql-core"
import { sql } from "drizzle-orm"

export const angsurantoko = mysqlTable("angsurantoko", {
	idAngsurantoko: varchar("id_angsurantoko", { length: 10 }).notNull(),
	idHutangtoko: varchar("id_hutangtoko", { length: 10 }).notNull(),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	tanggal: date({ mode: 'string' }).notNull(),
	angsuran: int().notNull(),
	keterangan: varchar({ length: 255 }).notNull(),
});

export const berkas = mysqlTable("berkas", {
	idberkas: int().autoincrement().notNull(),
	idSiswa: int().notNull(),
	akte: varchar({ length: 100 }).notNull(),
	kk: varchar({ length: 100 }).notNull(),
	ijasah: varchar({ length: 100 }).notNull(),
	skl: varchar({ length: 100 }).notNull(),
	skhun: varchar({ length: 100 }).notNull(),
	raport: varchar({ length: 100 }).notNull(),
	sp: varchar({ length: 100 }).notNull(),
});

export const berkasGuru = mysqlTable("berkas_guru", {
	idberkas: int().autoincrement().notNull(),
	nipy: int().notNull(),
	kk: varchar({ length: 200 }).notNull(),
	ijasah: varchar({ length: 200 }).notNull(),
	ktp: varchar({ length: 200 }).notNull(),
	sk: varchar({ length: 200 }).notNull(),
	foto: varchar({ length: 200 }).notNull(),
	sp: varchar({ length: 200 }).notNull(),
});

export const berkasPengabdian = mysqlTable("berkas_pengabdian", {
	idberkas: int().autoincrement().notNull(),
	nipy: int().notNull(),
	kk: varchar({ length: 200 }).notNull(),
	ijasah: varchar({ length: 200 }).notNull(),
	ktp: varchar({ length: 200 }).notNull(),
	sk: varchar({ length: 200 }).notNull(),
	foto: varchar({ length: 200 }).notNull(),
	sp: varchar({ length: 200 }).notNull(),
});

export const bulan = mysqlTable("bulan", {
	idBulan: varchar({ length: 15 }).default("0").notNull(),
	nmBulan: varchar({ length: 25 }),
	urutan: int(),
});

export const employees = mysqlTable("employees", {
	id: int().autoincrement().notNull(),
	employeesCode: varchar("employees_code", { length: 35 }).notNull(),
	employeesNip: varchar("employees_nip", { length: 30 }).notNull(),
	employeesEmail: varchar("employees_email", { length: 30 }).notNull(),
	employeesPassword: varchar("employees_password", { length: 100 }).notNull(),
	employeesName: varchar("employees_name", { length: 50 }).notNull(),
	positionId: int("position_id").notNull(),
	shiftId: int("shift_id").notNull(),
	buildingId: int("building_id").notNull(),
	photo: varchar({ length: 100 }).notNull(),
	createdLogin: datetime("created_login", { mode: 'string'}).notNull(),
	createdCookies: varchar("created_cookies", { length: 70 }).notNull(),
});

export const hutangtoko = mysqlTable("hutangtoko", {
	idHutangtoko: varchar("id_hutangtoko", { length: 10 }).notNull(),
	hutangke: varchar({ length: 50 }).notNull(),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	tanggal: date({ mode: 'string' }).notNull(),
	ket: varchar({ length: 100 }).notNull(),
	nominal: int().notNull(),
	sisa: int().notNull(),
});

export const identitas = mysqlTable("identitas", {
	npsn: varchar({ length: 8 }).notNull(),
	nmSekolah: varchar({ length: 100 }),
	alamat: varchar({ length: 255 }),
	kabupaten: varchar({ length: 100 }).notNull(),
	propinsi: varchar({ length: 100 }).notNull(),
	nipKepsek: varchar({ length: 20 }),
	nmKepsek: varchar({ length: 100 }),
	nipKaTu: varchar({ length: 20 }),
	nmKaTu: varchar({ length: 100 }),
	nipBendahara: varchar({ length: 20 }),
	nmBendahara: varchar({ length: 100 }),
	waApi: varchar("wa_api", { length: 20 }),
	logoKiri: varchar("logo_kiri", { length: 255 }),
	logoKanan: varchar("logo_kanan", { length: 100 }).notNull(),
});

export const info = mysqlTable("info", {
	id: int().autoincrement().notNull(),
	pesan: longtext().notNull(),
	tanggal: datetime({ mode: 'string'}).notNull(),
	tujuan: varchar({ length: 100 }).notNull(),
	tujuan1: varchar({ length: 100 }).notNull(),
});

export const infoGuru = mysqlTable("info_guru", {
	id: int().autoincrement().notNull(),
	pesan: longtext().notNull(),
	tanggal: datetime({ mode: 'string'}).notNull(),
	tujuan: varchar({ length: 100 }).notNull(),
	tujuan1: varchar({ length: 100 }).notNull(),
});

export const jenisBayar = mysqlTable("jenis_bayar", {
	idJenisBayar: int().autoincrement().notNull(),
	idPosBayar: int().references(() => posBayar.idPosBayar, { onDelete: "restrict", onUpdate: "cascade" } ),
	idTahunAjaran: int().references(() => tahunAjaran.idTahunAjaran, { onDelete: "restrict", onUpdate: "cascade" } ),
	nmJenisBayar: varchar({ length: 100 }),
	tipeBayar: mysqlEnum(['bulanan','bebas']).default("bulanan"),
});

export const jurnalKos = mysqlTable("jurnal_kos", {
	id: int().autoincrement().notNull(),
	idJurnalUmum: int(),
	idPosBayar: int().notNull(),
	idThnAjaran: int(),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	tgl: date({ mode: 'string' }),
	ket: varchar({ length: 100 }),
	kategori: varchar({ length: 255 }).default(""),
	penerimaan: double({ precision: 10, scale: 0 }),
	pengeluaran: double({ precision: 10, scale: 0 }),
});

export const jurnalPembangunan = mysqlTable("jurnal_pembangunan", {
	id: int().autoincrement().notNull(),
	idJurnalUmum: int(),
	idPosBayar: int().notNull(),
	idThnAjaran: int().notNull(),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	tgl: date({ mode: 'string' }),
	ket: varchar({ length: 255 }).default(""),
	kategori: varchar({ length: 255 }).default(""),
	penerimaan: double({ precision: 10, scale: 0 }),
	pengeluaran: double({ precision: 10, scale: 0 }),
});

export const jurnalUmum = mysqlTable("jurnal_umum", {
	id: int().autoincrement().notNull(),
	idPosBayar: int().notNull(),
	idThnAjaran: int(),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	tgl: date({ mode: 'string' }),
	ket: varchar({ length: 100 }),
	kategori: varchar({ length: 255 }),
	penerimaan: double({ precision: 10, scale: 0 }),
	pengeluaran: double({ precision: 10, scale: 0 }),
});

export const kelasSiswa = mysqlTable("kelas_siswa", {
	idKelas: int().autoincrement().notNull(),
	nmKelas: varchar({ length: 20 }),
	ketKelas: varchar({ length: 255 }),
	biayaDaftarBaru: int("biaya_daftar_baru").notNull(),
	biayaDaftarNaikunit: int("biaya_daftar_naikunit").notNull(),
});

export const keterangan = mysqlTable("keterangan", {
	idKet: int("id_ket").autoincrement().notNull(),
	keterangan: varchar({ length: 100 }).notNull(),
});

export const layoutKartu = mysqlTable("layout_kartu", {
	idLayoutKartu: tinyint("id_layout_kartu").autoincrement().notNull(),
	namaLayout: varchar("nama_layout", { length: 255 }),
	panjang: decimal({ precision: 10, scale: 3 }),
	lebar: decimal({ precision: 10, scale: 3 }),
	backgroundDepan: varchar("background_depan", { length: 255 }),
	backgroundBelakang: varchar("background_belakang", { length: 255 }),
	berlaku: tinyint(),
	gunakan: tinyint(),
});

export const mahasiswa = mysqlTable("mahasiswa", {
	idMahasiswa: int("id_mahasiswa").autoincrement().notNull(),
	nama: varchar({ length: 255 }),
	email: char({ length: 255 }),
	nisn: varchar({ length: 255 }).default(""),
	tempatLahir: varchar("tempat_lahir", { length: 255 }),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	tglLahir: date("tgl_lahir", { mode: 'string' }),
	kelas: varchar({ length: 255 }).default(""),
	fakultas: varchar({ length: 255 }),
	alamat: varchar({ length: 255 }),
	foto: varchar({ length: 50 }),
	qrcodeText: varchar("qrcode_text", { length: 255 }),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	tglInput: date("tgl_input", { mode: 'string' }),
	idUserInput: mediumint("id_user_input"),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	tglEdit: date("tgl_edit", { mode: 'string' }),
	idUserEdit: mediumint("id_user_edit"),
},
(table) => [
	unique("email").on(table.email),
]);

export const memodb = mysqlTable("memodb", {
	kwnum: varchar({ length: 20 }).notNull(),
	nominal: int().notNull(),
	payee: varchar({ length: 25 }).notNull(),
	pic: varchar({ length: 25 }).notNull(),
	tglkw: varchar({ length: 20 }).notNull(),
	ktrg: text().notNull(),
});

export const menu = mysqlTable("menu", {
	idMenu: smallint("id_menu").autoincrement().notNull(),
	namaMenu: varchar("nama_menu", { length: 50 }).notNull(),
	class: varchar({ length: 50 }),
	url: varchar({ length: 50 }),
	idModule: smallint("id_module"),
	idParent: smallint("id_parent"),
	aktif: tinyint().default(1).notNull(),
	new: tinyint().default(0).notNull(),
	urut: tinyint().default(0).notNull(),
},
(table) => [
	index("menu_module").on(table.idModule),
]);

export const menuRole = mysqlTable("menu_role", {
	id: smallint().autoincrement().notNull(),
	idMenu: smallint("id_menu").notNull().references(() => menu.idMenu, { onDelete: "cascade", onUpdate: "cascade" } ),
	idRole: smallint("id_role").notNull().references(() => role.idRole, { onDelete: "cascade", onUpdate: "cascade" } ),
},
(table) => [
	index("module_role_module").on(table.idMenu),
	index("module_role_role").on(table.idRole),
]);

export const appModule = mysqlTable("module", {
	idModule: smallint("id_module").autoincrement().notNull(),
	namaModule: varchar("nama_module", { length: 50 }),
	judulModule: varchar("judul_module", { length: 50 }),
	idModuleStatus: tinyint("id_module_status"),
	login: mysqlEnum(['Y','N','R']),
	deskripsi: varchar({ length: 50 }),
},
(table) => [
	index("module_module_status").on(table.idModuleStatus),
	unique("module_nama").on(table.namaModule),
]);

export const moduleRole = mysqlTable("module_role", {
	id: smallint().autoincrement().notNull(),
	idModule: smallint("id_module").notNull().references(() => appModule.idModule, { onDelete: "cascade", onUpdate: "cascade" } ),
	idRole: smallint("id_role").notNull().references(() => role.idRole, { onDelete: "cascade", onUpdate: "cascade" } ),
	readData: varchar("read_data", { length: 255 }).default("").notNull(),
	createData: varchar("create_data", { length: 255 }).default("").notNull(),
	updateData: varchar("update_data", { length: 255 }).default("").notNull(),
	deleteData: varchar("delete_data", { length: 255 }).default("").notNull(),
});

export const moduleStatus = mysqlTable("module_status", {
	idModuleStatus: tinyint("id_module_status").autoincrement().notNull(),
	namaStatus: varchar("nama_status", { length: 50 }),
	keterangan: varchar({ length: 255 }),
});

export const posBayar = mysqlTable("pos_bayar", {
	idPosBayar: int().autoincrement().notNull(),
	nmPosBayar: varchar({ length: 100 }),
	ketPosBayar: varchar({ length: 100 }),
	posUmum: int("pos_umum").notNull(),
	posPmb: int("pos_pmb").notNull(),
	posKost: int("pos_kost").notNull(),
});

export const presence = mysqlTable("presence", {
	presenceId: int("presence_id").autoincrement().notNull(),
	employeesId: int("employees_id").notNull(),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	presenceDate: date("presence_date", { mode: 'string' }).notNull(),
	timeIn: time("time_in").notNull(),
	timeOut: time("time_out").notNull(),
	presentId: int("present_id").notNull(),
	latitudeLongtitudeIn: varchar("latitude_longtitude_in", { length: 100 }).notNull(),
	latitudeLongtitudeOut: varchar("latitude_longtitude_out", { length: 100 }).notNull(),
	information: varchar({ length: 50 }).notNull(),
});

export const rbDistricts = mysqlTable("rb_districts", {
	id: char({ length: 7 }).notNull(),
	regencyId: char("regency_id", { length: 4 }).notNull().references(() => rbRegencies.id, { onDelete: "restrict", onUpdate: "restrict" } ),
	name: varchar({ length: 255 }).notNull(),
},
(table) => [
	index("districts_id_index").on(table.regencyId),
]);

export const rbGuru = mysqlTable("rb_guru", {
	nipy: int().notNull(),
	nama: varchar({ length: 150 }).notNull(),
	jenisKelamin: varchar("jenis_kelamin", { length: 10 }).notNull(),
	nuptk: varchar({ length: 100 }).notNull(),
	tempatLahir: varchar("tempat_lahir", { length: 255 }).notNull(),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	tglLahir: date("tgl_lahir", { mode: 'string' }).notNull(),
	alamat: varchar({ length: 255 }).notNull(),
	kelurahan: varchar({ length: 255 }).notNull(),
	kecamatan: varchar({ length: 255 }).notNull(),
	kabupaten: varchar({ length: 255 }).notNull(),
	provinsi: varchar({ length: 255 }).notNull(),
	status: varchar({ length: 100 }).notNull(),
	jarakTempuh: int("jarak_tempuh").notNull(),
	tmptMengajarSmp: varchar("tmpt_mengajar_smp", { length: 1 }).notNull(),
	tmptMengajarSma: varchar("tmpt_mengajar_sma", { length: 1 }).notNull(),
	tmptMengajarDiniyah: varchar("tmpt_mengajar_diniyah", { length: 1 }).notNull(),
	mataPelajaran: varchar("mata_pelajaran", { length: 255 }).notNull(),
	jumlahJam: int("jumlah_jam").notNull(),
	jabatan: varchar({ length: 150 }).notNull(),
	jabatanLain: varchar("jabatan_lain", { length: 150 }).notNull(),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	tanggalMasuk: date("tanggal_masuk", { mode: 'string' }).notNull(),
	tahunMasuk: varchar("tahun_masuk", { length: 4 }).notNull(),
	statusGuru: varchar("status_guru", { length: 25 }).notNull(),
	lulus: varchar({ length: 255 }).notNull(),
	tahunLulus: varchar("tahun_lulus", { length: 4 }).notNull(),
	jurusan: varchar({ length: 200 }).notNull(),
	alamatPendidikan: varchar("alamat_pendidikan", { length: 255 }).notNull(),
	kecamatanPend: varchar("kecamatan_pend", { length: 255 }).notNull(),
	kabupatenPend: varchar("kabupaten_pend", { length: 255 }).notNull(),
	provinsiPend: varchar("provinsi_pend", { length: 255 }).notNull(),
	nilaiAkhir: int("nilai_akhir").notNull(),
	nohp: varchar({ length: 30 }).notNull(),
});

export const rbHalaman = mysqlTable("rb_halaman", {
	idHalaman: int("id_halaman").autoincrement().notNull(),
	judul: varchar({ length: 255 }).notNull(),
	judulSeo: varchar("judul_seo", { length: 255 }).notNull(),
	isiHalaman: text("isi_halaman").notNull(),
	username: varchar({ length: 50 }).notNull(),
	status: mysqlEnum(['psb','journal']).notNull(),
});

export const rbJenisKelamin = mysqlTable("rb_jenis_kelamin", {
	idJenisKelamin: int("id_jenis_kelamin").autoincrement().notNull(),
	jenisKelamin: varchar("jenis_kelamin", { length: 50 }).notNull(),
});

export const rbJurusan = mysqlTable("rb_jurusan", {
	kodeJurusan: varchar("kode_jurusan", { length: 10 }).notNull(),
	namaJurusan: varchar("nama_jurusan", { length: 255 }).notNull(),
	namaJurusanEn: varchar("nama_jurusan_en", { length: 255 }).notNull(),
	bidangKeahlian: varchar("bidang_keahlian", { length: 150 }).notNull(),
	kompetensiUmum: varchar("kompetensi_umum", { length: 150 }).notNull(),
	kompetensiKhusus: varchar("kompetensi_khusus", { length: 150 }).notNull(),
	pejabat: varchar({ length: 100 }).notNull(),
	jabatan: varchar({ length: 100 }).notNull(),
	keterangan: text().notNull(),
	aktif: mysqlEnum(['Ya','Tidak']).notNull(),
});

export const rbKamar = mysqlTable("rb_kamar", {
	idKamar: int("id_kamar").autoincrement().notNull(),
	namaKamar: varchar("nama_kamar", { length: 100 }).notNull(),
	kuota: int().notNull(),
});

export const rbLevelUser = mysqlTable("rb_level_user", {
	idLevel: int("id_level").autoincrement().notNull(),
	namaLevel: varchar("nama_level", { length: 50 }).notNull(),
});

export const rbMenu = mysqlTable("rb_menu", {
	idMenu: int("id_menu").autoincrement().notNull(),
	idParent: int("id_parent").default(0).notNull(),
	namaMenu: varchar("nama_menu", { length: 30 }).notNull(),
	icon: varchar({ length: 20 }).notNull(),
	link: varchar({ length: 100 }).notNull(),
	aktif: mysqlEnum(['Ya','Tidak']).default("Ya").notNull(),
	urutan: int().notNull(),
	status: mysqlEnum(['psb','journal']).notNull(),
});

export const rbPanitiaPpdb = mysqlTable("rb_panitia_ppdb", {
	idPanitia: int("id_panitia").autoincrement().notNull(),
	nama: varchar({ length: 155 }).notNull(),
	nomerwa: varchar({ length: 25 }).notNull(),
});

export const rbPengabdian = mysqlTable("rb_pengabdian", {
	nipy: int().notNull(),
	nama: varchar({ length: 150 }).notNull(),
	jenisKelamin: varchar("jenis_kelamin", { length: 10 }).notNull(),
	tempatLahir: varchar("tempat_lahir", { length: 255 }).notNull(),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	tglLahir: date("tgl_lahir", { mode: 'string' }).notNull(),
	alamat: varchar({ length: 255 }).notNull(),
	kelurahan: varchar({ length: 255 }).notNull(),
	kecamatan: varchar({ length: 255 }).notNull(),
	kabupaten: varchar({ length: 255 }).notNull(),
	provinsi: varchar({ length: 255 }).notNull(),
	status: varchar({ length: 255 }).notNull(),
	jenisPengabdian: varchar("jenis_pengabdian", { length: 255 }).notNull(),
	tempatPengabdian: varchar("tempat_pengabdian", { length: 255 }).notNull(),
	jabatan: varchar({ length: 255 }).notNull(),
	statusGuru: varchar("status_guru", { length: 25 }).notNull(),
	tahunMasuk: varchar("tahun_masuk", { length: 4 }).notNull(),
});

export const rbProvinces = mysqlTable("rb_provinces", {
	id: char({ length: 2 }).notNull(),
	name: varchar({ length: 255 }).notNull(),
});

export const rbPsbAktivasi = mysqlTable("rb_psb_aktivasi", {
	idAktivasi: int("id_aktivasi").autoincrement().notNull(),
	kodePendaftaran: varchar("kode_pendaftaran", { length: 50 }).notNull(),
	namaLengkap: varchar("nama_lengkap", { length: 150 }).notNull(),
	status: mysqlEnum(['sma','smk','smp']).notNull(),
	proses: int().notNull(),
	waktuInput: datetime("waktu_input", { mode: 'string'}).notNull(),
});

export const rbPsbBerkas = mysqlTable("rb_psb_berkas", {
	idberkas: int().autoincrement().notNull(),
	idPendaftar: varchar({ length: 100 }).notNull(),
	akte: varchar({ length: 100 }).notNull(),
	kk: varchar({ length: 100 }).notNull(),
	ijasah: varchar({ length: 100 }).notNull(),
	ijasahlegal: varchar({ length: 100 }).notNull(),
	sp: varchar({ length: 100 }).notNull(),
});

export const rbPsbBrosur = mysqlTable("rb_psb_brosur", {
	brosur1: varchar({ length: 200 }).notNull(),
	brosur2: varchar({ length: 200 }).notNull(),
	peraturan: varchar({ length: 200 }).notNull(),
});

export const rbPsbDaftar = mysqlTable("rb_psb_daftar", {
	kodeDaftar: varchar("kode_daftar", { length: 50 }).notNull(),
	tahunAkademik: varchar("tahun_akademik", { length: 50 }).notNull(),
	email: varchar({ length: 50 }).notNull(),
	nama: varchar({ length: 200 }).notNull(),
	jenisKelamin: varchar("jenis_kelamin", { length: 50 }).notNull(),
	tempatLahir: varchar("tempat_lahir", { length: 100 }).notNull(),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	tanggalLahir: date("tanggal_lahir", { mode: 'string' }).notNull(),
	nik: varchar({ length: 30 }).notNull(),
	saudaraPp: varchar("saudara_pp", { length: 50 }).notNull(),
	statusKeluarga: varchar("status_keluarga", { length: 50 }).notNull(),
	anakKe: int("anak_ke").notNull(),
	dari: int().notNull(),
	sPendidikan: varchar("s_pendidikan", { length: 100 }).notNull(),
	domisili: varchar({ length: 10 }).notNull(),
	unitSekolah: varchar("unit_sekolah", { length: 200 }).notNull(),
	jurusan: varchar({ length: 200 }).notNull(),
	kelas: varchar({ length: 100 }).notNull(),
	statusSekolah: varchar("status_sekolah", { length: 100 }).notNull(),
	ijasahTerakhir: varchar("ijasah_terakhir", { length: 50 }).notNull(),
	namaSekolahAsal: varchar("nama_sekolah_asal", { length: 150 }).notNull(),
	alamatSekolah: varchar("alamat_sekolah", { length: 255 }).notNull(),
	nisn: varchar({ length: 50 }).notNull(),
	noKip: varchar("no_kip", { length: 50 }).notNull(),
	noKk: varchar("no_kk", { length: 25 }).notNull(),
	namaAyah: varchar("nama_ayah", { length: 200 }).notNull(),
	nikAyah: varchar("nik_ayah", { length: 30 }).notNull(),
	kondisiAyah: varchar("kondisi_ayah", { length: 30 }).notNull(),
	pendidikanTerakhirAyah: varchar("pendidikan_terakhir_ayah", { length: 100 }).notNull(),
	pekerjaanAyah: varchar("pekerjaan_ayah", { length: 100 }).notNull(),
	namaIbu: varchar("nama_ibu", { length: 200 }).notNull(),
	nikIbu: varchar("nik_ibu", { length: 30 }).notNull(),
	kondisiIbu: varchar("kondisi_ibu", { length: 30 }).notNull(),
	pendidikanTerakhirIbu: varchar("pendidikan_terakhir_ibu", { length: 100 }).notNull(),
	pekerjaanIbu: varchar("pekerjaan_ibu", { length: 100 }).notNull(),
	penghasilanOrtu: varchar("penghasilan_ortu", { length: 100 }).notNull(),
	nomorHp: varchar("nomor_hp", { length: 20 }).notNull(),
	noHpAlternatif: varchar("no_hp_alternatif", { length: 20 }).notNull(),
	alamat: varchar({ length: 500 }).notNull(),
	rt: varchar({ length: 4 }).notNull(),
	rw: varchar({ length: 4 }).notNull(),
	dusun: varchar({ length: 150 }).notNull(),
	kodePos: varchar("kode_pos", { length: 8 }).notNull(),
	provinsi: varchar({ length: 150 }).notNull(),
	kabupaten: varchar({ length: 150 }).notNull(),
	kecamatan: varchar({ length: 150 }).notNull(),
	kelurahan: varchar({ length: 150 }).notNull(),
	jenisPenyakit: varchar("jenis_penyakit", { length: 200 }).notNull(),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	sejak: date({ mode: 'string' }).notNull(),
	tindakanPengobatan: varchar("tindakan_pengobatan", { length: 500 }).notNull(),
	kondisiSekarang: varchar("kondisi_sekarang", { length: 100 }).notNull(),
	ukuranSeragamBaju: varchar("ukuran_seragam_baju", { length: 50 }).notNull(),
	ukuranCelanaRok: varchar("ukuran_celana_rok", { length: 40 }).notNull(),
	foto: varchar({ length: 255 }).notNull(),
	fotoKk: varchar("foto_kk", { length: 255 }).notNull(),
	fotobukti: varchar({ length: 200 }).notNull(),
	surat: varchar({ length: 255 }).notNull(),
	biayaDaftar: int("biaya_daftar").notNull(),
	kamar: varchar({ length: 100 }).notNull(),
});

export const rbPsbDaftarNaiktingkat = mysqlTable("rb_psb_daftar_naiktingkat", {
	nisn: varchar({ length: 20 }).notNull(),
	unitAsal: varchar("unit_asal", { length: 100 }).notNull(),
	kelasAsal: varchar("kelas_asal", { length: 100 }).notNull(),
	unitNaik: varchar("unit_naik", { length: 100 }).notNull(),
	kelasNaik: varchar("kelas_naik", { length: 100 }).notNull(),
	ukuranSeragamBaju: varchar("ukuran_seragam_baju", { length: 100 }).notNull(),
	ukuranCelanaRok: int("ukuran_celana_rok").notNull(),
	biayaDaftar: int("biaya_daftar").notNull(),
});

export const rbPsbHeader = mysqlTable("rb_psb_header", {
	header: varchar({ length: 100 }),
});

export const rbPsbNotifikasi = mysqlTable("rb_psb_notifikasi", {
	content: longtext().notNull(),
});

export const rbPsbPendaftaran = mysqlTable("rb_psb_pendaftaran", {
	idSantri: int("id_santri").autoincrement().notNull(),
	kodePendaftaran: varchar("kode_pendaftaran", { length: 50 }).notNull(),
	namaLengkap: varchar("nama_lengkap", { length: 255 }).notNull(),
	namaPanggilan: varchar("nama_panggilan", { length: 120 }).notNull(),
	jenisKelamin: varchar("jenis_kelamin", { length: 10 }).notNull(),
	nisn: varchar({ length: 50 }).notNull(),
	nik: varchar({ length: 50 }).notNull(),
	noKk: varchar("no_kk", { length: 50 }).notNull(),
	tempatLahir: varchar("tempat_lahir", { length: 100 }).notNull(),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	tanggalLahir: date("tanggal_lahir", { mode: 'string' }).notNull(),
	agama: varchar({ length: 10 }).notNull(),
	anakKe: varchar("anak_ke", { length: 10 }).notNull(),
	jumlahSaudara: varchar("jumlah_saudara", { length: 10 }).notNull(),
	kwarganegaraan: varchar({ length: 10 }).notNull(),
	alamatLengkap: text("alamat_lengkap").notNull(),
	idProvinsi: varchar("id_provinsi", { length: 10 }).notNull(),
	idKabupaten: varchar("id_kabupaten", { length: 10 }).notNull(),
	idKecamatan: varchar("id_kecamatan", { length: 10 }).notNull(),
	idDesa: varchar("id_desa", { length: 10 }).notNull(),
	kdPos: varchar("kd_pos", { length: 7 }).notNull(),
	alamatLain: text("alamat_lain").notNull(),
	telponSantri: varchar("telpon_santri", { length: 15 }).notNull(),
	namaAyah: varchar("nama_ayah", { length: 150 }).notNull(),
	pendidikanAyah: varchar("pendidikan_ayah", { length: 100 }).notNull(),
	statusAyah: varchar("status_ayah", { length: 50 }).notNull(),
	pekerjaanAyah: varchar("pekerjaan_ayah", { length: 255 }).notNull(),
	kisaranPenghasilanAyah: text("kisaran_penghasilan_ayah").notNull(),
	noTelponAyah: varchar("no_telpon_ayah", { length: 50 }).notNull(),
	namaIbu: varchar("nama_ibu", { length: 150 }).notNull(),
	pendidikanIbu: varchar("pendidikan_ibu", { length: 100 }).notNull(),
	statusIbu: varchar("status_ibu", { length: 25 }).notNull(),
	pekerjaanIbu: varchar("pekerjaan_ibu", { length: 255 }).notNull(),
	kisaranPenghasilanIbu: text("kisaran_penghasilan_ibu").notNull(),
	noTelponIbu: varchar("no_telpon_ibu", { length: 50 }).notNull(),
	namaWali: varchar("nama_wali", { length: 150 }).notNull(),
	pendidikanWali: text("pendidikan_wali").notNull(),
	pekerjaanWali: varchar("pekerjaan_wali", { length: 15 }).notNull(),
	kisaranPenghasilanWali: text("kisaran_penghasilan_wali").notNull(),
	tamatanDari: text("tamatan_dari").notNull(),
	alamatSekolah: text("alamat_sekolah").notNull(),
	tahunLulus: varchar("tahun_lulus", { length: 4 }).notNull(),
	pindahan: varchar({ length: 255 }).notNull(),
	dariSekolah: varchar("dari_sekolah", { length: 100 }).notNull(),
	alasan: text().notNull(),
	diTerimaYayasan: varchar("di_terima_yayasan", { length: 100 }).notNull(),
	tahun: varchar({ length: 5 }).notNull(),
	kelas: varchar({ length: 8 }).notNull(),
	unitSekolah: varchar("unit_sekolah", { length: 125 }).notNull(),
	idJurusan: varchar("id_jurusan", { length: 5 }).notNull(),
	password: varchar({ length: 50 }).notNull(),
	buktiTf: varchar("bukti_tf", { length: 100 }).notNull(),
	username: varchar({ length: 50 }).notNull(),
	jurAmbil: varchar("jur_ambil", { length: 50 }).notNull(),
});

export const rbPsbPendaftaranSaudara = mysqlTable("rb_psb_pendaftaran_saudara", {
	idSaudara: int("id_saudara").autoincrement().notNull(),
	idPendaftaran: int("id_pendaftaran").notNull(),
	namaSaudara: varchar("nama_saudara", { length: 150 }).notNull(),
	umurSaudara: int("umur_saudara").notNull(),
	pendidikanSaudara: varchar("pendidikan_saudara", { length: 255 }).notNull(),
});

export const rbPsbTes = mysqlTable("rb_psb_tes", {
	idTes: int("id_tes").autoincrement().notNull(),
	kodePendaftaran: varchar("kode_pendaftaran", { length: 50 }).notNull(),
	kesehatan: varchar({ length: 20 }).notNull(),
	wawancara: varchar({ length: 20 }).notNull(),
	tulis: varchar({ length: 20 }).notNull(),
});

export const rbRegencies = mysqlTable("rb_regencies", {
	id: char({ length: 4 }).notNull(),
	provinceId: char("province_id", { length: 2 }).notNull().references(() => rbProvinces.id, { onDelete: "restrict", onUpdate: "restrict" } ),
	name: varchar({ length: 255 }).notNull(),
},
(table) => [
	index("regencies_province_id_index").on(table.provinceId),
]);

export const rbSms = mysqlTable("rb_sms", {
	idSms: int("id_sms").autoincrement().notNull(),
	nohp: varchar({ length: 35 }).notNull(),
	pesan: text().notNull(),
	status: varchar({ length: 10 }).notNull(),
	statusNotif: varchar("status_notif", { length: 10 }).notNull(),
	waktu: datetime({ mode: 'string'}).notNull(),
	statusAudio: varchar("status_audio", { length: 10 }).notNull(),
});

export const rbSmsTemp = mysqlTable("rb_sms_temp", {
	idSms: int("id_sms").autoincrement().notNull(),
	nohp: varchar({ length: 35 }).notNull(),
	pesan: text().notNull(),
	status: varchar({ length: 10 }).notNull(),
	statusNotif: varchar("status_notif", { length: 10 }).notNull(),
	waktu: datetime({ mode: 'string'}).notNull(),
	statusAudio: varchar("status_audio", { length: 10 }).notNull(),
});

export const rbTahunAkademik = mysqlTable("rb_tahun_akademik", {
	idTahunAkademik: varchar("id_tahun_akademik", { length: 50 }).notNull(),
	namaTahun: varchar("nama_tahun", { length: 255 }).notNull(),
	keterangan: text().notNull(),
	aktif: mysqlEnum(['Ya','Tidak']).notNull(),
});

export const rbUsers = mysqlTable("rb_users", {
	idUser: int("id_user").autoincrement().notNull(),
	username: varchar({ length: 100 }).notNull(),
	password: text().notNull(),
	namaLengkap: varchar("nama_lengkap", { length: 100 }).notNull(),
	email: varchar({ length: 100 }).notNull(),
	noTelpon: varchar("no_telpon", { length: 15 }).notNull(),
	jabatan: varchar({ length: 150 }).notNull(),
	level: varchar({ length: 50 }).default("sekolah").notNull(),
	aktif: mysqlEnum(['Y','N']).notNull(),
});

export const rbVillages = mysqlTable("rb_villages", {
	id: char({ length: 10 }).notNull(),
	districtId: char("district_id", { length: 7 }).notNull().references(() => rbDistricts.id, { onDelete: "restrict", onUpdate: "restrict" } ),
	name: varchar({ length: 255 }).notNull(),
},
(table) => [
	index("villages_district_id_index").on(table.districtId),
]);

export const rbWarganegara = mysqlTable("rb_warganegara", {
	idWarga: int("id_warga").autoincrement().notNull(),
	namaWarga: varchar("nama_warga", { length: 50 }).notNull(),
});

export const role = mysqlTable("role", {
	idRole: smallint("id_role").autoincrement().notNull(),
	namaRole: varchar("nama_role", { length: 50 }).notNull(),
	judulRole: varchar("judul_role", { length: 50 }).notNull(),
	keterangan: varchar({ length: 50 }).notNull(),
	idModule: smallint("id_module").notNull(),
},
(table) => [
	unique("role_nama").on(table.namaRole),
]);

export const roleDetail = mysqlTable("role_detail", {
	idRoleDetail: tinyint("id_role_detail").autoincrement().notNull(),
	namaRoleDetail: varchar("nama_role_detail", { length: 255 }),
	judulRoleDetail: varchar("judul_role_detail", { length: 255 }),
});

export const settingAppTampilan = mysqlTable("setting_app_tampilan", {
	param: varchar({ length: 255 }).notNull(),
	value: text().notNull(),
});

export const settingAppUser = mysqlTable("setting_app_user", {
	idUser: int("id_user").notNull(),
	param: varchar({ length: 255 }).notNull(),
});

export const settingPrinter = mysqlTable("setting_printer", {
	idSettingPrinter: tinyint("id_setting_printer").autoincrement().notNull(),
	dpi: smallint(),
	marginKiri: decimal("margin_kiri", { precision: 10, scale: 2, unsigned: true }),
	marginAtas: decimal("margin_atas", { precision: 10, scale: 2, unsigned: true }),
	marginKartuKanan: decimal("margin_kartu_kanan", { precision: 10, scale: 2, unsigned: true }),
	marginKartuBawah: decimal("margin_kartu_bawah", { precision: 10, scale: 2, unsigned: true }),
	marginKartuDepanBelakang: decimal("margin_kartu_depan_belakang", { precision: 10, scale: 2, unsigned: true }),
	gunakan: tinyint(),
});

export const settingQrcode = mysqlTable("setting_qrcode", {
	idSettingQrcode: int("id_setting_qrcode").autoincrement().notNull(),
	version: tinyint().notNull(),
	ecc: mysqlEnum(['L','M','Q','H']).default("L").notNull(),
	sizeModule: decimal("size_module", { precision: 10, scale: 1 }).default('0.0').notNull(),
	padding: varchar({ length: 50 }).notNull(),
	globalText: mediumtext("global_text").notNull(),
	posisiKartu: varchar("posisi_kartu", { length: 255 }).notNull(),
	posisiTop: smallint("posisi_top").notNull(),
	posisiLeft: smallint("posisi_left").notNull(),
});

export const settingRegister = mysqlTable("setting_register", {
	param: varchar({ length: 255 }).notNull(),
	value: tinytext(),
});

export const settingWeb = mysqlTable("setting_web", {
	param: varchar({ length: 255 }).notNull(),
	value: tinytext(),
});

export const shift = mysqlTable("shift", {
	shiftId: int("shift_id").autoincrement().notNull(),
	shiftName: varchar("shift_name", { length: 20 }).notNull(),
	timeIn: time("time_in").notNull(),
	timeOut: time("time_out").notNull(),
});

export const siswa = mysqlTable("siswa", {
	idSiswa: int().autoincrement().notNull(),
	nisSiswa: varchar({ length: 25 }),
	nisnSiswa: varchar({ length: 25 }),
	nmSiswa: varchar({ length: 100 }),
	jkSiswa: varchar({ length: 15 }),
	agamaSiswa: varchar({ length: 15 }),
	idKelas: int().references(() => kelasSiswa.idKelas, { onDelete: "restrict", onUpdate: "cascade" } ),
	statusSiswa: mysqlEnum(['Aktif','Non Aktif','Pindah','Drop Out','Lulus']).default("Aktif"),
	password: varchar({ length: 200 }),
	nmOrtu: varchar({ length: 40 }),
	alamatOrtu: varchar({ length: 100 }),
	noHpOrtu: varchar({ length: 30 }),
	saldo: double().notNull(),
	statusGps: varchar("status_gps", { length: 10 }).notNull(),
	keterangan: varchar({ length: 25 }).notNull(),
	foto: varchar({ length: 100 }).notNull(),
	namaPembinaKamar: varchar("NamaPembinaKamar", { length: 200 }).notNull(),
	nohpPembinaKamar: varchar("NOHPPembinaKamar", { length: 50 }).notNull(),
	namaPembinaAsrama: varchar("NamaPembinaAsrama", { length: 200 }).notNull(),
	nohpPembinaAsrama: varchar("NOHPPembinaAsrama", { length: 50 }).notNull(),
	noHpSiswa: varchar({ length: 30 }).notNull(),
	pekerjaanortu: varchar({ length: 200 }).notNull(),
	tahunmasuk: varchar({ length: 4 }).notNull(),
	createdLogin: datetime("created_login", { mode: 'string'}).notNull(),
	createdCookies: varchar("created_cookies", { length: 70 }).notNull(),
},
(table) => [
	index("fk_status").on(table.statusSiswa),
]);

export const status = mysqlTable("status", {
	idStatus: int().autoincrement().notNull(),
	status: varchar({ length: 100 }).notNull(),
});

export const statusGuru = mysqlTable("status_guru", {
	idStatus: int().autoincrement().notNull(),
	status: varchar({ length: 100 }).notNull(),
});

export const swSite = mysqlTable("sw_site", {
	siteId: int("site_id").autoincrement().notNull(),
	siteUrl: varchar("site_url", { length: 100 }).notNull(),
	siteName: varchar("site_name", { length: 50 }).notNull(),
	siteCompany: varchar("site_company", { length: 30 }).notNull(),
	siteManager: varchar("site_manager", { length: 30 }).notNull(),
	siteDirector: varchar("site_director", { length: 30 }).notNull(),
	sitePhone: char("site_phone", { length: 12 }).notNull(),
	siteAddress: text("site_address").notNull(),
	siteDescription: text("site_description").notNull(),
	siteLogo: varchar("site_logo", { length: 50 }).notNull(),
	siteEmail: varchar("site_email", { length: 30 }).notNull(),
	siteEmailDomain: varchar("site_email_domain", { length: 50 }).notNull(),
	gmailHost: varchar("gmail_host", { length: 50 }).notNull(),
	gmailUsername: varchar("gmail_username", { length: 50 }).notNull(),
	gmailPassword: varchar("gmail_password", { length: 50 }).notNull(),
	gmailPort: varchar("gmail_port", { length: 10 }).notNull(),
});

export const tagihanBebas = mysqlTable("tagihan_bebas", {
	idTagihanBebas: int().autoincrement().notNull(),
	idJenisBayar: int().references(() => jenisBayar.idJenisBayar, { onDelete: "restrict", onUpdate: "cascade" } ),
	idSiswa: int().references(() => siswa.idSiswa, { onDelete: "cascade", onUpdate: "cascade" } ),
	idKelas: int().references(() => kelasSiswa.idKelas, { onDelete: "restrict", onUpdate: "cascade" } ),
	totalTagihan: int(),
	statusBayar: mysqlEnum(['0','1','2']).default("0"),
	fotoBukti1: varchar("foto_bukti1", { length: 150 }).default(""),
	fotoBukti2: varchar("foto_bukti2", { length: 150 }).default(""),
	fotoBukti3: varchar("foto_bukti3", { length: 150 }).default(""),
	keterangan: text(),
},
(table) => [
	index("fk_t_jenis").on(table.idJenisBayar),
	index("fk_t_siswa").on(table.idSiswa),
	index("fk_t_kelas").on(table.idKelas),
]);

export const tagihanBebasBayar = mysqlTable("tagihan_bebas_bayar", {
	idTagihanBebasBayar: int().autoincrement().notNull(),
	idTagihanBebas: int().references(() => tagihanBebas.idTagihanBebas, { onDelete: "cascade", onUpdate: "cascade" } ),
	tglBayar: datetime({ mode: 'string'}),
	jumlahBayar: int(),
	ketBayar: varchar({ length: 100 }),
	caraBayar: mysqlEnum(['Tunai','Transfer']).default("Tunai"),
	sprin: varchar({ length: 1 }),
});

export const tagihanBulanan = mysqlTable("tagihan_bulanan", {
	idTagihanBulanan: int().autoincrement().notNull(),
	idJenisBayar: int().references(() => jenisBayar.idJenisBayar, { onDelete: "restrict", onUpdate: "cascade" } ),
	idSiswa: int().references(() => siswa.idSiswa, { onDelete: "cascade", onUpdate: "cascade" } ),
	idKelas: int().references(() => kelasSiswa.idKelas, { onDelete: "restrict", onUpdate: "cascade" } ),
	idBulan: varchar({ length: 15 }).references(() => bulan.idBulan, { onDelete: "restrict", onUpdate: "cascade" } ),
	jumlahBayar: int(),
	tglBayar: datetime({ mode: 'string'}),
	tglUpdate: datetime({ mode: 'string'}),
	statusBayar: mysqlEnum(['0','1']).default("0"),
	caraBayar: mysqlEnum(['Tunai','Transfer']).default("Tunai"),
	fotoBukti1: varchar("foto_bukti1", { length: 150 }),
	fotoBukti2: varchar("foto_bukti2", { length: 150 }),
	fotoBukti3: varchar("foto_bukti3", { length: 150 }),
	keterangan: longtext(),
	sprin: varchar({ length: 1 }),
});

export const tagihanBulananBayar = mysqlTable("tagihan_bulanan_bayar", {
	idTagihanBulananBayar: int().autoincrement().notNull(),
	idTagihanBulanan: int(),
	idSiswa: int(),
	idJenisBayar: int(),
	tglBayar: varchar({ length: 50 }),
	jumlahBayar: int(),
	caraBayar: varchar({ length: 50 }),
});

export const tahun = mysqlTable("tahun", {
	id: int().autoincrement().notNull(),
	tahun: varchar({ length: 4 }).notNull(),
});

export const tahunAjaran = mysqlTable("tahun_ajaran", {
	idTahunAjaran: int().autoincrement().notNull(),
	nmTahunAjaran: varchar({ length: 9 }),
	aktif: mysqlEnum(['Y','T']).default("Y"),
	thnajaran: varchar({ length: 10 }),
});

export const tandatangan = mysqlTable("tandatangan", {
	idTandatangan: tinyint("id_tandatangan").autoincrement().notNull(),
	kotaTandatangan: varchar("kota_tandatangan", { length: 255 }),
	namaTandatangan: varchar("nama_tandatangan", { length: 255 }),
	nipTandatangan: varchar("nip_tandatangan", { length: 255 }),
	jabatan: varchar({ length: 255 }),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	tglTandatangan: date("tgl_tandatangan", { mode: 'string' }),
	fileTandatangan: varchar("file_tandatangan", { length: 50 }),
	fileCapTandatangan: varchar("file_cap_tandatangan", { length: 50 }),
	gunakan: tinyint(),
});

export const transaksi = mysqlTable("transaksi", {
	idTransaksi: varchar("id_transaksi", { length: 50 }).notNull(),
	idSiswa: varchar({ length: 50 }).notNull(),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	tanggal: date({ mode: 'string' }).notNull(),
	debit: int().notNull(),
	kredit: int().notNull(),
	keterangan: varchar({ length: 50 }).notNull(),
});

export const universitas = mysqlTable("universitas", {
	idUniversitas: tinyint("id_universitas").autoincrement().notNull(),
	namaUniversitas: varchar("nama_universitas", { length: 255 }).default("0").notNull(),
	alamat: varchar({ length: 255 }).default("0").notNull(),
	tlpFax: varchar("tlp_fax", { length: 255 }).default("0").notNull(),
	website: varchar({ length: 255 }).default("0").notNull(),
	namaKementerian: varchar("nama_kementerian", { length: 255 }).default("0").notNull(),
	logo: varchar({ length: 255 }).default("0").notNull(),
});

export const user = mysqlTable("user", {
	idUser: int("id_user").autoincrement().notNull(),
	email: varchar({ length: 255 }).notNull(),
	username: varchar({ length: 255 }).notNull(),
	nama: varchar({ length: 255 }).notNull(),
	password: varchar({ length: 255 }).notNull(),
	verified: tinyint().notNull(),
	status: tinyint().default(1).notNull(),
	created: datetime({ mode: 'string'}).notNull(),
	idRole: smallint("id_role").notNull(),
	avatar: varchar({ length: 255 }).default("0").notNull(),
	idUserInput: int("id_user_input").notNull(),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	tglInput: date("tgl_input", { mode: 'string' }),
	idUserUpdate: int("id_user_update").notNull(),
	// you can use { mode: 'date' }, if you want to have Date as type for this column
	tglUpdate: date("tgl_update", { mode: 'string' }),
},
(table) => [
	index("user_role").on(table.idRole),
]);

export const users = mysqlTable("users", {
	username: varchar({ length: 50 }).notNull(),
	password: varchar({ length: 50 }).notNull(),
	namaLengkap: varchar("nama_lengkap", { length: 100 }).notNull(),
	email: varchar({ length: 100 }).notNull(),
	noTelp: varchar("no_telp", { length: 20 }).notNull(),
	level: varchar({ length: 20 }).default("admin").notNull(),
	blokir: mysqlEnum(['Y','N']).default("N").notNull(),
	idSession: varchar("id_session", { length: 100 }).notNull(),
	lastLogin: timestamp("last_login", { mode: 'string' }),
	foto: varchar({ length: 150 }).notNull(),
	jabatan: varchar({ length: 150 }).notNull(),
	tgbidang: varchar({ length: 150 }).notNull(),
	msabdi: varchar({ length: 100 }).notNull(),
});

export const userCookie = mysqlTable("user_cookie", {
	id: int().autoincrement().notNull(),
	idUser: int("id_user").default(0).notNull(),
	selector: varchar({ length: 255 }).notNull(),
	token: varchar({ length: 255 }).notNull(),
	expires: datetime({ mode: 'string'}).notNull(),
},
(table) => [
	index("cookie_auth").on(table.idUser),
]);

export const userRole = mysqlTable("user_role", {
	id: smallint().autoincrement().notNull(),
	idUser: smallint("id_user").notNull(),
	idRole: smallint("id_role").notNull(),
},
(table) => [
	index("module_role_module").on(table.idUser),
	index("module_role_role").on(table.idRole),
]);

export const userToken = mysqlTable("user_token", {
	id: int().autoincrement().notNull(),
	selector: varchar({ length: 255 }).notNull(),
	token: varchar({ length: 255 }).notNull(),
	action: mysqlEnum(['register','remember','recovery','activation']).notNull(),
	idUser: int("id_user").default(0).notNull(),
	created: datetime({ mode: 'string'}).notNull(),
	expires: datetime({ mode: 'string'}).notNull(),
});

export const wilayah2020 = mysqlTable("wilayah_2020", {
	kode: varchar({ length: 13 }).notNull(),
	nama: varchar({ length: 100 }),
});
export const slipBayarBebas = mysqlView("slip_bayar_bebas", {
	idTagihanBebasBayar: int().default(0).notNull(),
	idTagihanBebas: int(),
	tglBayar: datetime({ mode: 'string'}),
	jumlahBayar: int(),
	ketBayar: varchar({ length: 100 }),
	caraBayar: mysqlEnum(['Tunai','Transfer']).default("Tunai"),
	idJenisBayar: int(),
	idSiswa: int(),
	nisSiswa: varchar({ length: 25 }),
	nisnSiswa: varchar({ length: 25 }),
	nmSiswa: varchar({ length: 100 }),
	jkSiswa: varchar({ length: 15 }),
	agamaSiswa: varchar({ length: 15 }),
	idKelas: int(),
	statusSiswa: mysqlEnum(['Aktif','Non Aktif','Pindah','Drop Out','Lulus']).default("Aktif"),
	nmKelas: varchar({ length: 20 }),
	idTahunAjaran: int(),
	nmJenisBayar: varchar({ length: 100 }),
	tipeBayar: mysqlEnum(['bulanan','bebas']).default("bulanan"),
	nmTahunAjaran: varchar({ length: 9 }),
	aktif: mysqlEnum(['Y','T']).default("Y"),
	sprin: varchar({ length: 1 }),
}).algorithm("undefined").sqlSecurity("invoker").as(sql`select \`u1366060_ib\`.\`tagihan_bebas_bayar\`.\`idTagihanBebasBayar\` AS \`idTagihanBebasBayar\`,\`u1366060_ib\`.\`tagihan_bebas_bayar\`.\`idTagihanBebas\` AS \`idTagihanBebas\`,\`u1366060_ib\`.\`tagihan_bebas_bayar\`.\`tglBayar\` AS \`tglBayar\`,\`u1366060_ib\`.\`tagihan_bebas_bayar\`.\`jumlahBayar\` AS \`jumlahBayar\`,\`u1366060_ib\`.\`tagihan_bebas_bayar\`.\`ketBayar\` AS \`ketBayar\`,\`u1366060_ib\`.\`tagihan_bebas_bayar\`.\`caraBayar\` AS \`caraBayar\`,\`u1366060_ib\`.\`tagihan_bebas\`.\`idJenisBayar\` AS \`idJenisBayar\`,\`u1366060_ib\`.\`tagihan_bebas\`.\`idSiswa\` AS \`idSiswa\`,\`u1366060_ib\`.\`siswa\`.\`nisSiswa\` AS \`nisSiswa\`,\`u1366060_ib\`.\`siswa\`.\`nisnSiswa\` AS \`nisnSiswa\`,\`u1366060_ib\`.\`siswa\`.\`nmSiswa\` AS \`nmSiswa\`,\`u1366060_ib\`.\`siswa\`.\`jkSiswa\` AS \`jkSiswa\`,\`u1366060_ib\`.\`siswa\`.\`agamaSiswa\` AS \`agamaSiswa\`,\`u1366060_ib\`.\`siswa\`.\`idKelas\` AS \`idKelas\`,\`u1366060_ib\`.\`siswa\`.\`statusSiswa\` AS \`statusSiswa\`,\`u1366060_ib\`.\`kelas_siswa\`.\`nmKelas\` AS \`nmKelas\`,\`u1366060_ib\`.\`jenis_bayar\`.\`idTahunAjaran\` AS \`idTahunAjaran\`,\`u1366060_ib\`.\`jenis_bayar\`.\`nmJenisBayar\` AS \`nmJenisBayar\`,\`u1366060_ib\`.\`jenis_bayar\`.\`tipeBayar\` AS \`tipeBayar\`,\`u1366060_ib\`.\`tahun_ajaran\`.\`nmTahunAjaran\` AS \`nmTahunAjaran\`,\`u1366060_ib\`.\`tahun_ajaran\`.\`aktif\` AS \`aktif\`,\`u1366060_ib\`.\`tagihan_bebas_bayar\`.\`sprin\` AS \`sprin\` from (((((\`u1366060_ib\`.\`tagihan_bebas_bayar\` join \`u1366060_ib\`.\`tagihan_bebas\` on(\`u1366060_ib\`.\`tagihan_bebas_bayar\`.\`idTagihanBebas\` = \`u1366060_ib\`.\`tagihan_bebas\`.\`idTagihanBebas\`)) join \`u1366060_ib\`.\`siswa\` on(\`u1366060_ib\`.\`tagihan_bebas\`.\`idSiswa\` = \`u1366060_ib\`.\`siswa\`.\`idSiswa\`)) join \`u1366060_ib\`.\`kelas_siswa\` on(\`u1366060_ib\`.\`siswa\`.\`idKelas\` = \`u1366060_ib\`.\`kelas_siswa\`.\`idKelas\`)) join \`u1366060_ib\`.\`jenis_bayar\` on(\`u1366060_ib\`.\`tagihan_bebas\`.\`idJenisBayar\` = \`u1366060_ib\`.\`jenis_bayar\`.\`idJenisBayar\`)) join \`u1366060_ib\`.\`tahun_ajaran\` on(\`u1366060_ib\`.\`jenis_bayar\`.\`idTahunAjaran\` = \`u1366060_ib\`.\`tahun_ajaran\`.\`idTahunAjaran\`))`);

export const viewDetilBayar = mysqlView("view_detil_bayar", {
	idJenisBayar: int().default(0).notNull(),
	idPosBayar: int(),
	idTahunAjaran: int(),
	nmJenisBayar: varchar({ length: 100 }),
	tipeBayar: mysqlEnum(['bulanan','bebas']).default("bulanan"),
	nmPosBayar: varchar({ length: 100 }),
	nmTahunAjaran: varchar({ length: 9 }),
	aktif: mysqlEnum(['Y','T']).default("Y"),
}).algorithm("undefined").sqlSecurity("invoker").as(sql`select \`u1366060_ib\`.\`jenis_bayar\`.\`idJenisBayar\` AS \`idJenisBayar\`,\`u1366060_ib\`.\`jenis_bayar\`.\`idPosBayar\` AS \`idPosBayar\`,\`u1366060_ib\`.\`jenis_bayar\`.\`idTahunAjaran\` AS \`idTahunAjaran\`,\`u1366060_ib\`.\`jenis_bayar\`.\`nmJenisBayar\` AS \`nmJenisBayar\`,\`u1366060_ib\`.\`jenis_bayar\`.\`tipeBayar\` AS \`tipeBayar\`,\`u1366060_ib\`.\`pos_bayar\`.\`nmPosBayar\` AS \`nmPosBayar\`,\`u1366060_ib\`.\`tahun_ajaran\`.\`nmTahunAjaran\` AS \`nmTahunAjaran\`,\`u1366060_ib\`.\`tahun_ajaran\`.\`aktif\` AS \`aktif\` from ((\`u1366060_ib\`.\`jenis_bayar\` join \`u1366060_ib\`.\`pos_bayar\` on(\`u1366060_ib\`.\`jenis_bayar\`.\`idPosBayar\` = \`u1366060_ib\`.\`pos_bayar\`.\`idPosBayar\`)) join \`u1366060_ib\`.\`tahun_ajaran\` on(\`u1366060_ib\`.\`jenis_bayar\`.\`idTahunAjaran\` = \`u1366060_ib\`.\`tahun_ajaran\`.\`idTahunAjaran\`))`);

export const viewDetilJenisBayar = mysqlView("view_detil_jenis_bayar", {
	idJenisBayar: int().default(0).notNull(),
	idPosBayar: int(),
	idTahunAjaran: int(),
	nmJenisBayar: varchar({ length: 100 }),
	tipeBayar: mysqlEnum(['bulanan','bebas']).default("bulanan"),
	nmPosBayar: varchar({ length: 100 }),
	nmTahunAjaran: varchar({ length: 9 }),
	aktif: mysqlEnum(['Y','T']).default("Y"),
}).algorithm("undefined").sqlSecurity("invoker").as(sql`select \`u1366060_ib\`.\`jenis_bayar\`.\`idJenisBayar\` AS \`idJenisBayar\`,\`u1366060_ib\`.\`jenis_bayar\`.\`idPosBayar\` AS \`idPosBayar\`,\`u1366060_ib\`.\`jenis_bayar\`.\`idTahunAjaran\` AS \`idTahunAjaran\`,\`u1366060_ib\`.\`jenis_bayar\`.\`nmJenisBayar\` AS \`nmJenisBayar\`,\`u1366060_ib\`.\`jenis_bayar\`.\`tipeBayar\` AS \`tipeBayar\`,\`u1366060_ib\`.\`pos_bayar\`.\`nmPosBayar\` AS \`nmPosBayar\`,\`u1366060_ib\`.\`tahun_ajaran\`.\`nmTahunAjaran\` AS \`nmTahunAjaran\`,\`u1366060_ib\`.\`tahun_ajaran\`.\`aktif\` AS \`aktif\` from ((\`u1366060_ib\`.\`jenis_bayar\` join \`u1366060_ib\`.\`pos_bayar\` on(\`u1366060_ib\`.\`jenis_bayar\`.\`idPosBayar\` = \`u1366060_ib\`.\`pos_bayar\`.\`idPosBayar\`)) join \`u1366060_ib\`.\`tahun_ajaran\` on(\`u1366060_ib\`.\`jenis_bayar\`.\`idTahunAjaran\` = \`u1366060_ib\`.\`tahun_ajaran\`.\`idTahunAjaran\`))`);

export const viewDetilSiswa = mysqlView("view_detil_siswa", {
	idSiswa: int().default(0).notNull(),
	nisSiswa: varchar({ length: 25 }),
	nisnSiswa: varchar({ length: 25 }),
	nmSiswa: varchar({ length: 100 }),
	jkSiswa: varchar({ length: 15 }),
	agamaSiswa: varchar({ length: 15 }),
	idKelas: int(),
	statusSiswa: mysqlEnum(['Aktif','Non Aktif','Pindah','Drop Out','Lulus']).default("Aktif"),
	nmKelas: varchar({ length: 20 }),
	ketKelas: varchar({ length: 255 }),
	nmOrtu: varchar({ length: 40 }),
	alamatOrtu: varchar({ length: 100 }),
	noHpOrtu: varchar({ length: 30 }),
	saldo: double().notNull(),
	keterangan: varchar({ length: 25 }).notNull(),
	password: varchar({ length: 200 }),
	foto: varchar({ length: 100 }).notNull(),
	namaPembinaKamar: varchar("NamaPembinaKamar", { length: 200 }).notNull(),
	nohpPembinaKamar: varchar("NOHPPembinaKamar", { length: 50 }).notNull(),
	namaPembinaAsrama: varchar("NamaPembinaAsrama", { length: 200 }).notNull(),
	nohpPembinaAsrama: varchar("NOHPPembinaAsrama", { length: 50 }).notNull(),
	noHpSiswa: varchar({ length: 30 }).notNull(),
	pekerjaanortu: varchar({ length: 200 }).notNull(),
	tahunmasuk: varchar({ length: 4 }).notNull(),
}).algorithm("undefined").sqlSecurity("invoker").as(sql`select \`u1366060_ib\`.\`siswa\`.\`idSiswa\` AS \`idSiswa\`,\`u1366060_ib\`.\`siswa\`.\`nisSiswa\` AS \`nisSiswa\`,\`u1366060_ib\`.\`siswa\`.\`nisnSiswa\` AS \`nisnSiswa\`,\`u1366060_ib\`.\`siswa\`.\`nmSiswa\` AS \`nmSiswa\`,\`u1366060_ib\`.\`siswa\`.\`jkSiswa\` AS \`jkSiswa\`,\`u1366060_ib\`.\`siswa\`.\`agamaSiswa\` AS \`agamaSiswa\`,\`u1366060_ib\`.\`siswa\`.\`idKelas\` AS \`idKelas\`,\`u1366060_ib\`.\`siswa\`.\`statusSiswa\` AS \`statusSiswa\`,\`u1366060_ib\`.\`kelas_siswa\`.\`nmKelas\` AS \`nmKelas\`,\`u1366060_ib\`.\`kelas_siswa\`.\`ketKelas\` AS \`ketKelas\`,\`u1366060_ib\`.\`siswa\`.\`nmOrtu\` AS \`nmOrtu\`,\`u1366060_ib\`.\`siswa\`.\`alamatOrtu\` AS \`alamatOrtu\`,\`u1366060_ib\`.\`siswa\`.\`noHpOrtu\` AS \`noHpOrtu\`,\`u1366060_ib\`.\`siswa\`.\`saldo\` AS \`saldo\`,\`u1366060_ib\`.\`siswa\`.\`keterangan\` AS \`keterangan\`,\`u1366060_ib\`.\`siswa\`.\`password\` AS \`password\`,\`u1366060_ib\`.\`siswa\`.\`foto\` AS \`foto\`,\`u1366060_ib\`.\`siswa\`.\`NamaPembinaKamar\` AS \`NamaPembinaKamar\`,\`u1366060_ib\`.\`siswa\`.\`NOHPPembinaKamar\` AS \`NOHPPembinaKamar\`,\`u1366060_ib\`.\`siswa\`.\`NamaPembinaAsrama\` AS \`NamaPembinaAsrama\`,\`u1366060_ib\`.\`siswa\`.\`NOHPPembinaAsrama\` AS \`NOHPPembinaAsrama\`,\`u1366060_ib\`.\`siswa\`.\`noHpSiswa\` AS \`noHpSiswa\`,\`u1366060_ib\`.\`siswa\`.\`pekerjaanortu\` AS \`pekerjaanortu\`,\`u1366060_ib\`.\`siswa\`.\`tahunmasuk\` AS \`tahunmasuk\` from (\`u1366060_ib\`.\`siswa\` join \`u1366060_ib\`.\`kelas_siswa\` on(\`u1366060_ib\`.\`siswa\`.\`idKelas\` = \`u1366060_ib\`.\`kelas_siswa\`.\`idKelas\`))`);

export const viewLaporanBayarBulanan = mysqlView("view_laporan_bayar_bulanan", {
	idTagihanBulanan: int().default(0).notNull(),
	idJenisBayar: int(),
	idSiswa: int(),
	idKelas: int(),
	idBulan: varchar({ length: 15 }),
	jumlahBayar: int(),
	tglBayar: datetime({ mode: 'string'}),
	tglUpdate: datetime({ mode: 'string'}),
	statusBayar: mysqlEnum(['0','1']).default("0"),
	idTahunAjaran: int(),
	nmJenisBayar: varchar({ length: 100 }),
	nmTahunAjaran: varchar({ length: 9 }),
	nisSiswa: varchar({ length: 25 }),
	nmSiswa: varchar({ length: 100 }),
	nmKelas: varchar({ length: 20 }),
	nmBulan: varchar({ length: 25 }),
	urutan: int(),
	caraBayar: mysqlEnum(['Tunai','Transfer']).default("Tunai"),
	sprin: varchar({ length: 1 }),
}).algorithm("undefined").sqlSecurity("invoker").as(sql`select \`u1366060_ib\`.\`tagihan_bulanan\`.\`idTagihanBulanan\` AS \`idTagihanBulanan\`,\`u1366060_ib\`.\`tagihan_bulanan\`.\`idJenisBayar\` AS \`idJenisBayar\`,\`u1366060_ib\`.\`tagihan_bulanan\`.\`idSiswa\` AS \`idSiswa\`,\`u1366060_ib\`.\`tagihan_bulanan\`.\`idKelas\` AS \`idKelas\`,\`u1366060_ib\`.\`tagihan_bulanan\`.\`idBulan\` AS \`idBulan\`,\`u1366060_ib\`.\`tagihan_bulanan\`.\`jumlahBayar\` AS \`jumlahBayar\`,\`u1366060_ib\`.\`tagihan_bulanan\`.\`tglBayar\` AS \`tglBayar\`,\`u1366060_ib\`.\`tagihan_bulanan\`.\`tglUpdate\` AS \`tglUpdate\`,\`u1366060_ib\`.\`tagihan_bulanan\`.\`statusBayar\` AS \`statusBayar\`,\`u1366060_ib\`.\`jenis_bayar\`.\`idTahunAjaran\` AS \`idTahunAjaran\`,\`u1366060_ib\`.\`jenis_bayar\`.\`nmJenisBayar\` AS \`nmJenisBayar\`,\`u1366060_ib\`.\`tahun_ajaran\`.\`nmTahunAjaran\` AS \`nmTahunAjaran\`,\`u1366060_ib\`.\`siswa\`.\`nisSiswa\` AS \`nisSiswa\`,\`u1366060_ib\`.\`siswa\`.\`nmSiswa\` AS \`nmSiswa\`,\`u1366060_ib\`.\`kelas_siswa\`.\`nmKelas\` AS \`nmKelas\`,\`u1366060_ib\`.\`bulan\`.\`nmBulan\` AS \`nmBulan\`,\`u1366060_ib\`.\`bulan\`.\`urutan\` AS \`urutan\`,\`u1366060_ib\`.\`tagihan_bulanan\`.\`caraBayar\` AS \`caraBayar\`,\`u1366060_ib\`.\`tagihan_bulanan\`.\`sprin\` AS \`sprin\` from (((((\`u1366060_ib\`.\`tagihan_bulanan\` join \`u1366060_ib\`.\`jenis_bayar\` on(\`u1366060_ib\`.\`tagihan_bulanan\`.\`idJenisBayar\` = \`u1366060_ib\`.\`jenis_bayar\`.\`idJenisBayar\`)) join \`u1366060_ib\`.\`tahun_ajaran\` on(\`u1366060_ib\`.\`jenis_bayar\`.\`idTahunAjaran\` = \`u1366060_ib\`.\`tahun_ajaran\`.\`idTahunAjaran\`)) join \`u1366060_ib\`.\`siswa\` on(\`u1366060_ib\`.\`tagihan_bulanan\`.\`idSiswa\` = \`u1366060_ib\`.\`siswa\`.\`idSiswa\`)) join \`u1366060_ib\`.\`kelas_siswa\` on(\`u1366060_ib\`.\`siswa\`.\`idKelas\` = \`u1366060_ib\`.\`kelas_siswa\`.\`idKelas\`)) join \`u1366060_ib\`.\`bulan\` on(\`u1366060_ib\`.\`tagihan_bulanan\`.\`idBulan\` = \`u1366060_ib\`.\`bulan\`.\`idBulan\`))`);