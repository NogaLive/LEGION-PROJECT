import re
from typing import List

def extract_hashtags(text: str) -> List[str]:
    """
    Busca palabras que empiecen por # en un texto.
    Ejemplo: "Hola #mundo #dev" -> ["mundo", "dev"]
    """
    if not text:
        return []
    
    # Regex para encontrar hashtags (alfanuméricos)
    hashtags = re.findall(r"#(\w+)", text)
    # Eliminamos duplicados y convertimos a minúsculas
    return list(set([tag.lower() for tag in hashtags]))