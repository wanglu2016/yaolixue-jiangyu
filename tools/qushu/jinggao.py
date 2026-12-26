"""取：药物警告（撤市、黑框）与 ChEMBL 的 drug 表。"""
import ch
ch.save("warnings.json", ch.page("drug_warning", {}, key="drug_warnings"))
ch.save("drugs.json", ch.page("drug", {}, key="drugs"))
