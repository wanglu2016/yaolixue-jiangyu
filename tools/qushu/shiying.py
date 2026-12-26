"""取：适应症。"""
import ch
ch.save("indications.json", ch.page("drug_indication", {}, key="drug_indications"))
