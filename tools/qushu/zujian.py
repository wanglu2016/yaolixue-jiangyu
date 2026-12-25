"""取：靶点组件（蛋白质分类挂在这里）、ATC 分类树。ChEMBL。"""
import ch

comp = ch.page("target_component", {}, key="target_components")
out = []
for c in comp:
    out.append({
        "component_id": c.get("component_id"),
        "accession": c.get("accession"),
        "description": c.get("description"),
        "component_type": c.get("component_type"),
        "organism": c.get("organism"),
        "tax_id": c.get("tax_id"),
        "gene": next((s.get("component_synonym") for s in (c.get("target_component_synonyms") or [])
                      if s.get("syn_type") == "GENE_SYMBOL"), None),
        "syn": [s.get("component_synonym") for s in (c.get("target_component_synonyms") or [])
                if s.get("syn_type") in ("UNIPROT", "GENE_SYMBOL")][:6],
        "cls": [x.get("protein_classification_id") for x in (c.get("protein_classifications") or [])],
    })
ch.save("components.json", out)

ch.save("atc.json", ch.page("atc_class", {}, key="atc"))
