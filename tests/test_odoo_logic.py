import ast
import csv
from pathlib import Path
import unittest
import xml.etree.ElementTree as ET

from odoo_addons.axiomos_erp.models.core_logic import (
    compute_first_principles_metrics,
    evaluate_daily_time_blocks,
    evaluate_pod_metrics,
    validate_meeting_rules,
    calculate_walk_out_savings,
    compute_decision_grade,
    format_minutes_to_clock,
    evaluate_axiomos_health,
)

ADDON_ROOT = Path(__file__).resolve().parent.parent / 'odoo_addons' / 'axiomos_erp'


class TestOdooAxiomOSLogic(unittest.TestCase):
    def test_module_1_first_principles(self):
        res = compute_first_principles_metrics(65000000, [750000, 550000], 6500000)
        self.assertEqual(res['raw_material_cost'], 1300000)
        self.assertEqual(res['raw_cost_percentage'], 2.0)
        self.assertEqual(res['idiocy_index'], 50.0)
        self.assertEqual(res['verdict'], 'RADICAL_BREAKTHROUGH_OPPORTUNITY')
        self.assertEqual(res['potential_savings_percent'], 90.0)

    def test_module_2_time_blocks(self):
        blocks = [
            {'start_minute': 420, 'duration_minutes': 60, 'context': 'SpaceX', 'category': 'DEEP_TECH'},
            {'start_minute': 480, 'duration_minutes': 45, 'context': 'SpaceX', 'category': 'CRITICAL_DECISION'},
        ]
        clean = evaluate_daily_time_blocks('SpaceX', 6.5, blocks)
        self.assertEqual(clean['context_switch_violations'], 0)
        self.assertTrue(clean['sleep_compliant'])
        self.assertGreaterEqual(clean['focus_efficiency_score'], 95)

        messy = evaluate_daily_time_blocks('SpaceX', 4.5, blocks + [
            {'start_minute': 540, 'duration_minutes': 25, 'context': 'OtherCo', 'category': 'OPS_SYNC'},
        ])
        self.assertEqual(messy['context_switch_violations'], 1)
        self.assertFalse(messy['sleep_compliant'])
        self.assertLess(messy['focus_efficiency_score'], clean['focus_efficiency_score'])

    def test_module_3_flat_org_pod(self):
        pod = evaluate_pod_metrics(1, 6, 'Budi DRI', 100000, 40000, 30, 10)
        self.assertTrue(pod['is_autonomous'])
        self.assertEqual(pod['budget_utilization_percent'], 40.0)
        self.assertEqual(pod['output_per_hour'], 3.0)

    def test_module_4_anti_meeting_and_velocity(self):
        valid = validate_meeting_rules(
            'Putuskan pemasok baja tahan karat 304L hari ini',
            15,
            [{'contribution_role': 'Lead Metalurgi', 'hourly_rate_cost': 600, 'is_spectator': False}],
        )
        self.assertTrue(valid['approved'])
        self.assertEqual(valid['burn_rate_per_minute'], 10.0)

        walkout = calculate_walk_out_savings(30, 5, 600)
        self.assertEqual(walkout['minutes_saved'], 25)
        self.assertEqual(walkout['cost_saved'], 250.0)
        self.assertEqual(compute_decision_grade(2.5), 'S')

    def test_extended_helpers_and_health_parity(self):
        self.assertEqual(format_minutes_to_clock(-10), '00:00')
        self.assertEqual(format_minutes_to_clock(450), '07:30')
        self.assertEqual(format_minutes_to_clock(1500), '01:00')

        incomplete = compute_first_principles_metrics(0, [100])
        self.assertEqual(incomplete['verdict'], 'DATA_INCOMPLETE')
        self.assertEqual(incomplete['savings_amount'], 0.0)

        incremental = compute_first_principles_metrics(200, [100], 140)
        self.assertEqual(incremental['verdict'], 'INCREMENTAL')
        self.assertEqual(incremental['savings_amount'], 60.0)

        tb = evaluate_daily_time_blocks(
            'SpaceX',
            7.0,
            [
                {'start_minute': 420, 'duration_minutes': 30, 'context': 'SpaceX', 'category': 'DEEP_TECH'},
                {'start_minute': 430, 'duration_minutes': 30, 'context': 'SpaceX', 'category': 'CRITICAL_DECISION'},
                {'start_minute': 480, 'duration_minutes': 15, 'context': 'Personal', 'category': 'RECOVERY'},
            ],
        )
        self.assertEqual(tb['context_switch_violations'], 0)
        self.assertEqual(tb['overlap_count'], 1)

        bad_pod = evaluate_pod_metrics(4, 12, '', 1000, 1500, 10, 5)
        self.assertFalse(bad_pod['is_autonomous'])
        self.assertTrue(bad_pod['is_over_budget'])
        self.assertEqual(len(bad_pod['compliance_issues']), 4)

        mtg = validate_meeting_rules(
            'Putuskan spesifikasi aktuator utama hari ini',
            20,
            [
                {'contribution_role': 'Lead', 'hourly_rate_cost': 1200, 'is_spectator': False, 'walked_out': False},
                {'contribution_role': 'Support', 'hourly_rate_cost': 600, 'is_spectator': False, 'walked_out': True},
            ],
        )
        self.assertTrue(mtg['approved'])
        self.assertEqual(mtg['active_participant_count'], 1)
        self.assertEqual(mtg['active_burn_rate_per_minute'], 20.0)

        healthy = evaluate_axiomos_health(50.0, 95, 0, 100, True, 0, 100, True)
        self.assertEqual(healthy['grade'], 'S')
        self.assertGreaterEqual(healthy['overall_score'], 90)

        degraded = evaluate_axiomos_health(1.2, 30, 2, 0, False, 2, 0, False)
        self.assertEqual(degraded['grade'], 'C')
        self.assertLess(degraded['overall_score'], 40)

    def test_odoo_addon_structural_integrity(self):
        manifest = ast.literal_eval((ADDON_ROOT / '__manifest__.py').read_text(encoding='utf-8'))
        for rel_path in manifest['data']:
            self.assertTrue((ADDON_ROOT / rel_path).is_file(), f'Missing manifest data file: {rel_path}')

        models_tree = ast.parse((ADDON_ROOT / 'models' / 'axiomos_models.py').read_text(encoding='utf-8'))
        defined_models = set()
        for node in ast.walk(models_tree):
            if isinstance(node, ast.Assign):
                for target in node.targets:
                    if isinstance(target, ast.Name) and target.id == '_name':
                        if isinstance(node.value, ast.Constant) and isinstance(node.value.value, str):
                            defined_models.add(node.value.value)

        self.assertEqual(len(defined_models), 8)

        with (ADDON_ROOT / 'security' / 'ir.model.access.csv').open(encoding='utf-8') as f:
            acl_models = {row['model_id:id'] for row in csv.DictReader(f)}

        for model_name in defined_models:
            expected_acl_id = 'model_' + model_name.replace('.', '_')
            self.assertIn(expected_acl_id, acl_models, f'Missing ACL entry for {model_name}')

        views_root = ET.parse(ADDON_ROOT / 'views' / 'axiomos_views.xml').getroot()
        self.assertEqual(len(views_root.findall('.//tree')), 0, 'Odoo 20 XML must use <list>, not legacy <tree>')

        for field_el in views_root.findall('.//record/field[@name="model"]'):
            self.assertIn(field_el.text, defined_models)
        for field_el in views_root.findall('.//record/field[@name="res_model"]'):
            self.assertIn(field_el.text, defined_models)

        seed_root = ET.parse(ADDON_ROOT / 'data' / 'seed_data.xml').getroot()
        for rec_el in seed_root.findall('.//record'):
            self.assertIn(rec_el.attrib.get('model'), defined_models)

    def test_odoo_views_and_seed_fields_and_buttons_match_models(self):
        models_tree = ast.parse((ADDON_ROOT / 'models' / 'axiomos_models.py').read_text(encoding='utf-8'))
        model_fields = {}
        model_methods = {}

        for node in models_tree.body:
            if isinstance(node, ast.ClassDef):
                mname = None
                flds = set()
                meths = set()
                for item in node.body:
                    if isinstance(item, ast.Assign):
                        for target in item.targets:
                            if isinstance(target, ast.Name):
                                if target.id == '_name' and isinstance(item.value, ast.Constant):
                                    mname = item.value.value
                                else:
                                    flds.add(target.id)
                    elif isinstance(item, ast.FunctionDef):
                        meths.add(item.name)
                if mname:
                    model_fields[mname] = flds
                    model_methods[mname] = meths

        seed_root = ET.parse(ADDON_ROOT / 'data' / 'seed_data.xml').getroot()
        for rec in seed_root.findall('.//record'):
            model_name = rec.attrib['model']
            for fld in rec.findall('field'):
                field_name = fld.attrib['name']
                self.assertIn(
                    field_name,
                    model_fields[model_name],
                    f'Unknown seed field {model_name}.{field_name} in {rec.attrib.get("id")}',
                )

        one2many_child_models = {
            'line_ids': 'axiomos.first.principles.line',
            'block_ids': 'axiomos.time.block',
            'participant_ids': 'axiomos.meeting.participant',
        }

        views_root = ET.parse(ADDON_ROOT / 'views' / 'axiomos_views.xml').getroot()

        def validate_arch(element, current_model, view_id):
            for child in element:
                if child.tag == 'field':
                    field_name = child.attrib.get('name')
                    if field_name:
                        self.assertIn(
                            field_name,
                            model_fields[current_model],
                            f'Unknown view field {current_model}.{field_name} in {view_id}',
                        )
                    if list(child):
                        validate_arch(child, one2many_child_models.get(field_name, current_model), view_id)
                elif child.tag == 'button' and child.attrib.get('type') == 'object':
                    btn_name = child.attrib.get('name')
                    if btn_name:
                        self.assertIn(
                            btn_name,
                            model_methods[current_model],
                            f'Unknown view button method {current_model}.{btn_name} in {view_id}',
                        )
                else:
                    validate_arch(child, current_model, view_id)

        for rec in views_root.findall('.//record'):
            if rec.attrib.get('model') != 'ir.ui.view':
                continue
            m_el = rec.find('field[@name="model"]')
            arch_el = rec.find('field[@name="arch"]')
            if m_el is not None and arch_el is not None:
                validate_arch(arch_el, m_el.text, rec.attrib.get('id'))


if __name__ == '__main__':
    unittest.main()
