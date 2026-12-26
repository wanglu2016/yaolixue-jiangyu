"""取：已上市（max_phase 4）的分子。单独一个作业，顺便把总数打出来。"""
import ch, urllib.parse
for q in ({"max_phase": 4}, {"max_phase__gte": 4}, {}):
    u = f"{ch.BASE}/molecule.json?" + urllib.parse.urlencode(dict(q, limit=1, format="json"))
    print(q, "总数", ch.get(u)["page_meta"]["total_count"], flush=True)

mol = ch.page("molecule", {"max_phase": 4}, key="molecules", cap=20000)
keep = ("molecule_chembl_id pref_name max_phase first_approval molecule_type withdrawn_flag "
        "oral parenteral topical black_box_warning natural_product prodrug indication_class "
        "usan_year usan_stem usan_stem_definition chirality dosed_ingredient availability_type "
        "atc_classifications structure_type").split()
out = []
for m in mol:
    r = {k: m.get(k) for k in keep}
    s = m.get("molecule_structures") or {}
    r["smiles"] = s.get("canonical_smiles"); r["inchikey"] = s.get("standard_inchi_key")
    p = m.get("molecule_properties") or {}
    for k in ("full_mwt", "alogp", "hba", "hbd", "psa", "rtb", "aromatic_rings", "qed_weighted",
              "cx_logp", "cx_logd", "cx_most_apka", "cx_most_bpka", "heavy_atoms", "num_ro5_violations"):
        r[k] = p.get(k)
    h = m.get("molecule_hierarchy") or {}
    r["parent"] = h.get("parent_chembl_id") or m.get("molecule_chembl_id")
    r["syn"] = sorted({(x.get("molecule_synonym") or "").strip()
                       for x in (m.get("molecule_synonyms") or [])
                       if x.get("syn_type") in ("INN", "USAN", "BAN", "JAN", "USP", "FDA", "ATC")})[:8]
    out.append(r)
ch.save("molecules.json", out)
