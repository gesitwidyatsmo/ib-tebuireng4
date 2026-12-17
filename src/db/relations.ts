import { relations } from "drizzle-orm/relations";
import { posBayar, jenisBayar, tahunAjaran, menu, menuRole, role, appModule, moduleRole, rbRegencies, rbDistricts, rbProvinces, rbVillages, kelasSiswa, siswa, tagihanBebas, tagihanBebasBayar, bulan, tagihanBulanan } from "./schema";

export const jenisBayarRelations = relations(jenisBayar, ({one, many}) => ({
	posBayar: one(posBayar, {
		fields: [jenisBayar.idPosBayar],
		references: [posBayar.idPosBayar]
	}),
	tahunAjaran: one(tahunAjaran, {
		fields: [jenisBayar.idTahunAjaran],
		references: [tahunAjaran.idTahunAjaran]
	}),
	tagihanBebas: many(tagihanBebas),
	tagihanBulanans: many(tagihanBulanan),
}));

export const posBayarRelations = relations(posBayar, ({many}) => ({
	jenisBayars: many(jenisBayar),
}));

export const tahunAjaranRelations = relations(tahunAjaran, ({many}) => ({
	jenisBayars: many(jenisBayar),
}));

export const menuRoleRelations = relations(menuRole, ({one}) => ({
	menu: one(menu, {
		fields: [menuRole.idMenu],
		references: [menu.idMenu]
	}),
	role: one(role, {
		fields: [menuRole.idRole],
		references: [role.idRole]
	}),
}));

export const menuRelations = relations(menu, ({many}) => ({
	menuRoles: many(menuRole),
}));

export const roleRelations = relations(role, ({many}) => ({
	menuRoles: many(menuRole),
	moduleRoles: many(moduleRole),
}));

export const moduleRoleRelations = relations(moduleRole, ({one}) => ({
	module: one(appModule, {
		fields: [moduleRole.idModule],
		references: [appModule.idModule]
	}),
	role: one(role, {
		fields: [moduleRole.idRole],
		references: [role.idRole]
	}),
}));

export const moduleRelations = relations(appModule, ({many}) => ({
	moduleRoles: many(moduleRole),
}));

export const rbDistrictsRelations = relations(rbDistricts, ({one, many}) => ({
	rbRegency: one(rbRegencies, {
		fields: [rbDistricts.regencyId],
		references: [rbRegencies.id]
	}),
	rbVillages: many(rbVillages),
}));

export const rbRegenciesRelations = relations(rbRegencies, ({one, many}) => ({
	rbDistricts: many(rbDistricts),
	rbProvince: one(rbProvinces, {
		fields: [rbRegencies.provinceId],
		references: [rbProvinces.id]
	}),
}));

export const rbProvincesRelations = relations(rbProvinces, ({many}) => ({
	rbRegencies: many(rbRegencies),
}));

export const rbVillagesRelations = relations(rbVillages, ({one}) => ({
	rbDistrict: one(rbDistricts, {
		fields: [rbVillages.districtId],
		references: [rbDistricts.id]
	}),
}));

export const siswaRelations = relations(siswa, ({one, many}) => ({
	kelasSiswa: one(kelasSiswa, {
		fields: [siswa.idKelas],
		references: [kelasSiswa.idKelas]
	}),
	tagihanBebas: many(tagihanBebas),
	tagihanBulanans: many(tagihanBulanan),
}));

export const kelasSiswaRelations = relations(kelasSiswa, ({many}) => ({
	siswas: many(siswa),
	tagihanBebas: many(tagihanBebas),
	tagihanBulanans: many(tagihanBulanan),
}));

export const tagihanBebasRelations = relations(tagihanBebas, ({one, many}) => ({
	jenisBayar: one(jenisBayar, {
		fields: [tagihanBebas.idJenisBayar],
		references: [jenisBayar.idJenisBayar]
	}),
	kelasSiswa: one(kelasSiswa, {
		fields: [tagihanBebas.idKelas],
		references: [kelasSiswa.idKelas]
	}),
	siswa: one(siswa, {
		fields: [tagihanBebas.idSiswa],
		references: [siswa.idSiswa]
	}),
	tagihanBebasBayars: many(tagihanBebasBayar),
}));

export const tagihanBebasBayarRelations = relations(tagihanBebasBayar, ({one}) => ({
	tagihanBeba: one(tagihanBebas, {
		fields: [tagihanBebasBayar.idTagihanBebas],
		references: [tagihanBebas.idTagihanBebas]
	}),
}));

export const tagihanBulananRelations = relations(tagihanBulanan, ({one}) => ({
	bulan: one(bulan, {
		fields: [tagihanBulanan.idBulan],
		references: [bulan.idBulan]
	}),
	jenisBayar: one(jenisBayar, {
		fields: [tagihanBulanan.idJenisBayar],
		references: [jenisBayar.idJenisBayar]
	}),
	kelasSiswa: one(kelasSiswa, {
		fields: [tagihanBulanan.idKelas],
		references: [kelasSiswa.idKelas]
	}),
	siswa: one(siswa, {
		fields: [tagihanBulanan.idSiswa],
		references: [siswa.idSiswa]
	}),
}));

export const bulanRelations = relations(bulan, ({many}) => ({
	tagihanBulanans: many(tagihanBulanan),
}));