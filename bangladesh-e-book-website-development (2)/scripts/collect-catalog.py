"""Import the publicly listed NCTB PDF links into a local, reproducible catalog."""
import html
import json
import re
import urllib.request
from pathlib import Path
from urllib.parse import unquote

url = 'https://educationbd.org/nctb-book-download/'
markup = urllib.request.urlopen(url, timeout=45).read().decode()
tables = [t for t in re.findall(r'<table\b.*?</table>', markup, re.S) if 'drive.google.com/file/d/' in t]
grades = ['1', '2', '3', '4', '5', '6', '7', '8', '9–10', '11–12']
assert len(tables) == 11, f'Unexpected source layout: {len(tables)} tables'

def plain(value):
    return html.unescape(re.sub(r'<[^>]+>', '', value)).strip()

def category(title):
    t = title.lower()
    if 'english' in t and not ('ict' in t or 'technology' in t): return 'English', 'english'
    if 'math' in t: return 'Mathematics', 'math'
    if 'bangladesh' in t or 'geography' in t or 'civics' in t: return 'Bangladesh & Global Studies', 'global'
    if 'technology' in t or 'ict' in t: return 'ICT', 'ict'
    if any(w in t for w in ['science', 'physics', 'chemistry', 'biology', 'agriculture']): return 'Science', 'science'
    if any(w in t for w in ['bangla', 'charupath', 'anandapath', 'saptoborna', 'sahitya', 'sahapath']): return 'Bangla', 'bangla'
    if any(w in t for w in ['religion', 'islam', 'hindu', 'buddhist', 'christian']): return 'Religion & Ethics', 'global'
    if any(w in t for w in ['account', 'finance', 'business', 'economics']): return 'Business Studies', 'math'
    return 'Arts & Life Skills', 'english'

result = []
for grade, table in zip(grades, tables[1:]):
    level = 'Primary' if grade in ['1', '2', '3', '4', '5'] else 'Higher secondary' if grade == '11–12' else 'Secondary'
    for row in re.findall(r'<tr\b.*?</tr>', table, re.S):
        cells = re.findall(r'<td\b[^>]*>(.*?)</td>', row, re.S)
        if len(cells) < 3: continue
        name_match = re.search(r'<strong[^>]*>(.*?)</strong>', cells[1], re.S)
        if not name_match: continue
        title = plain(name_match.group(1))
        title_bn = plain(cells[1][name_match.end():]) or title
        subject, cover = category(title)
        links = re.findall(r'https://drive.google.com/file/d/([^/]+)/', row)
        links = list(dict.fromkeys(unquote(link) for link in links))
        for index, drive_id in enumerate(links):
            language = 'English' if index == 1 or subject == 'English' or title == 'ICT (English Version)' else 'Bangla'
            slug = re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-')
            book_id = f'{slug}-{grade.replace("–", "-")}-{language.lower()}'
            result.append({
                'id': book_id, 'title': title, 'titleBn': title_bn, 'subject': subject,
                'grade': grade, 'level': level, 'language': language, 'year': 2026,
                'description': f'Explore {title.lower()} with the NCTB textbook for Class {grade}. This {language}-language edition brings the national curriculum to your screen, with lessons, activities, and exercises for independent learning or classroom study. Read online or download the free PDF to learn at your own pace.',
                'cover': cover, 'driveId': drive_id,
                'sourceUrl': 'https://nctb.gov.bd/pages/static-pages/695b97ffc4774958d7b70329',
                'downloads': 0, 'position': len(result) + 20,
            })

featured = [('Bangla', '9–10', 'Bangla'), ('English', '6', 'English'), ('Mathematics', '8', 'Bangla'), ('Science', '7', 'Bangla'), ('Bangladesh & Global Studies', '9–10', 'Bangla')]
for index, (subject, grade, language) in enumerate(featured):
    book = next(b for b in result if b['subject'] == subject and b['grade'] == grade and b['language'] == language and (subject != 'Bangladesh & Global Studies' or b['title'].lower() == 'bangladesh and global studies'))
    book['position'] = index
result.sort(key=lambda b: b['position'])
assert len({b['id'] for b in result}) == len(result)
Path('src/lib/catalog-data.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
print(f'Imported {len(result)} textbook editions across all 12 classes into src/lib/catalog-data.json')
