"""
Krama — Official Python Client SDK
Copyright © 2026 Anagatam Technologies. All rights reserved.

Apache-2.0 License | https://github.com/Anagatam/Krama
"""

__version__ = "1.0.0"
__author__ = "Anagatam Technologies"
__license__ = "Apache-2.0"

from krama.client import DEFAULT_BASE_URL, KramaApiError, KramaClient

__all__ = [
    "KramaClient",
    "KramaApiError",
    "DEFAULT_BASE_URL",
    "__version__",
    "__author__",
    "__license__",
]
