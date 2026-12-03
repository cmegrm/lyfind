import unittest
from lyfind.users import person_name

class NameFormattingTests(unittest.TestCase):
    def test_lowercase_and_hyphenated_names(self):
        result = person_name('princess', 'miole', 'maturan', 'iii')
        self.assertEqual(result[:5], ('Princess Miole Maturan III', 'Princess', 'Miole', 'Maturan', 'III'))
        self.assertEqual(person_name('ana-marie', '', "o’brien")[1:4], ('Ana-Marie', '', 'O’Brien'))
    def test_preserve_intentional_casing_and_unicode(self):
        self.assertEqual(person_name('María', '', 'McDonald')[1:4], ('María', '', 'McDonald'))

    def test_matching_tolerates_known_item_typos_without_rewriting_text(self):
        from lyfind.matching import desc_tokens
        self.assertEqual(desc_tokens('backpak'), desc_tokens('backpack'))
        self.assertEqual(desc_tokens('walet'), desc_tokens('wallet'))
