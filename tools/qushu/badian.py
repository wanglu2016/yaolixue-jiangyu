"""取：靶点及其蛋白质分类树。ChEMBL。"""
import ch

# 蛋白质分类树（疆域的大洲与郡县就是它）
ch.save("protein_class.json", ch.page("protein_classification", {}, key="protein_classifications"))

# 全部靶点（人的 + 其他，机制表里会引用到病原体靶点）
tg = ch.page("target", {}, key="targets")
out = []
for t in tg:
    comps = []
    for c in (t.get("target_components") or []):
        comps.append({
            "accession": c.get("accession"),
            "component_description": c.get("component_description"),
            "component_type": c.get("component_type"),
            "relationship": c.get("relationship"),
            "classes": [x.get("l8") or x.get("l7") or x.get("l6") or x.get("l5") or x.get("l4")
                        or x.get("l3") or x.get("l2") or x.get("l1")
                        for x in (c.get("protein_classifications") or [])],
            "class_ids": [x.get("protein_classification_id") for x in (c.get("protein_classifications") or [])],
            "gene": next((s.get("component_synonym") for s in (c.get("target_component_synonyms") or [])
                          if s.get("syn_type") == "GENE_SYMBOL"), None),
        })
    out.append({"target_chembl_id": t.get("target_chembl_id"), "pref_name": t.get("pref_name"),
                "organism": t.get("organism"), "target_type": t.get("target_type"),
                "tax_id": t.get("tax_id"), "species_group_flag": t.get("species_group_flag"),
                "components": comps})
ch.save("targets.json", out)
