# SPDX-License-Identifier: Apache-2.0
"""Check the short-selection endpoint against a v1.7.1 core using a fake model."""

import importlib.util
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import AsyncMock, patch

from fastapi import HTTPException


def load_overlay(root, module_name):
    path = root.joinpath(*module_name.split(".")).with_suffix(".py")
    spec = importlib.util.spec_from_file_location(module_name, path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[module_name] = module
    spec.loader.exec_module(module)
    return module


if __name__ != "__main__":
    raise RuntimeError("Run the regression directly with the v1.7.1 core on PYTHONPATH.")
overlay = Path(sys.argv.pop(1))
translation = load_overlay(overlay, "deeptutor.reading.translation")
router = load_overlay(overlay, "deeptutor.api.routers.reading_extensions")


class QuickTranslationTests(unittest.IsolatedAsyncioTestCase):
    async def test_model_receives_only_verified_selection_and_nearby_text(self):
        model = AsyncMock(return_value=json.dumps({
            "translation": "秩", "note": "在线性代数中使用。", "target_language": "zh",
        }))
        first = "The officer's rank is a matter of seniority."
        second = "A matrix has rank equal to the number of pivots."
        distant = "DISTANT TEXT " * 100
        unit = f"{first} {distant} {second} {distant}"
        with (
            patch.object(router, "assert_learning_material"),
            patch.object(router, "allowed_reading_extensions", return_value={"translation"}),
            patch.object(router, "ReadingStore") as store,
            patch.object(translation, "complete", model),
        ):
            store.return_value.unit_text.return_value = unit
            result = await router.quick_translate(
                "material", router.QuickTranslationPayload(locator=3, selection="rank", context=second),
            )
        self.assertEqual(result.translation, "秩")
        model.assert_awaited_once()
        sent = json.loads(model.await_args.kwargs["prompt"])
        self.assertEqual(sent["selection"], "rank")
        self.assertIn(second, sent["surrounding_context"])
        self.assertNotIn(first, sent["surrounding_context"])
        self.assertLessEqual(len(sent["surrounding_context"]), len("rank") + 320)
        self.assertNotIn("material", sent)
        store.return_value.unit_text.assert_called_once_with("material", 3)

    async def test_rejects_unverified_text_before_calling_model(self):
        with (
            patch.object(router, "assert_learning_material"),
            patch.object(router, "allowed_reading_extensions", return_value=None),
            patch.object(router, "ReadingStore") as store,
            patch.object(translation, "complete", new_callable=AsyncMock) as model,
        ):
            store.return_value.unit_text.return_value = "A basis is given on this page."
            with self.assertRaises(HTTPException) as raised:
                await router.quick_translate(
                    "material", router.QuickTranslationPayload(locator=1, selection="not on this page"),
                )
            self.assertEqual(raised.exception.status_code, 400)
            model.assert_not_awaited()

    async def test_disallowed_extension_never_reads_page(self):
        with (
            patch.object(router, "assert_learning_material"),
            patch.object(router, "allowed_reading_extensions", return_value=set()),
            patch.object(router, "ReadingStore") as store,
        ):
            with self.assertRaises(HTTPException) as raised:
                await router.quick_translate(
                    "material", router.QuickTranslationPayload(locator=1, selection="rank"),
                )
            self.assertEqual(raised.exception.status_code, 403)
            store.assert_not_called()


unittest.main()
