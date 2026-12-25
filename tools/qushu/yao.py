"""取：已上市药物、作用机制、适应症、警告。ChEMBL。"""
import ch

# 1 全部 max_phase=4 的分子（已获批上市）
mol = ch.page("molecule", {"max_phase": 4}, key="molecules")
keep = ("molecule_chembl_id pref_name max_phase first_approval molecule_type withdrawn_flag "
        "oral parenteral topical black_box_warning natural_product prodrug indication_class "
        "usan_year usan_stem usan_stem_definition chirality dosed_ingredient availability_type "
        "atc_classifications structure_type").split()
out = []
for m in mol:
    r = {k: m.get(k) for k in keep}
    s = m.get("molecule_structures") or {}
    r["smiles"] = s.get("canonical_smiles")
    r["inchikey"] = s.get("standard_inchi_key")
    p = m.get("molecule_properties") or {}
    for k in ("full_mwt", "alogp", "hba", "hbd", "psa", "rtb", "aromatic_rings", "qed_weighted",
              "cx_logp", "cx_logd", "cx_most_apka", "cx_most_bpka", "heavy_atoms", "num_ro5_violations"):
        r[k] = p.get(k)
    out.append(r)
ch.save("molecules.json", out)

# 2 作用机制：药 → 靶点
ch.save("mechanisms.json", ch.page("mechanism", {}, key="mechanisms"))

# 3 适应症
ch.save("indications.json", ch.page("drug_indication", {}, key="drug_indications"))

# 4 药物警告（撤市、黑框）
ch.save("warnings.json", ch.page("drug_warning", {}, key="drug_warnings"))

# 5 ChEMBL 自己的 drug 表（含 usan 年、给药途径、研发机构）
ch.save("drugs.json", ch.page("drug", {}, key="drugs"))
