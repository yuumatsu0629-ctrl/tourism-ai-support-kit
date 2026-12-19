#!/usr/bin/env python3
"""One-time migration: v0.2 single-file hotel JSON -> v0.3 hotel.json + faq.json.

Usage: python3 -I migrate-from-v02.py <v0.2-root> <v0.3-root>
The v0.2 folder is only READ. Nothing in it is modified.

Changes made to the data format (see CHANGELOG.md):
  * hotel settings and FAQ are separate files
  * language key 'pt' -> 'pt-BR' everywhere
  * keywords become {ja, ko, pt-BR, any}
  * value-bearing answers become templates ({{check_in}} etc.)
  * every FAQ gets a boolean `critical` and an optional `exclude` list
"""
import json, re, sys, pathlib

SRC = pathlib.Path(sys.argv[1]); DST = pathlib.Path(sys.argv[2])
HOTELS = ["demo-hotel", "haneul-guesthouse", "pousada-sol-bonito"]
HANGUL = re.compile(r"[\uac00-\ud7a3\u1100-\u11ff\u3130-\u318f]")
CJK = re.compile(r"[\u3040-\u30ff\u3400-\u9fff]")
ANY_LATIN = {"wifi", "wi-fi", "ssid", "wifi password", "check-in", "check-out", "buffet", "checkin", "checkout"}

CRITICAL_IDS = {2, 5, 11, 15, 17, 18, 20, 21, 22}
CRITICAL_CATS = {"checkin", "cancel", "emergency"}

EXTRA = {  # id -> {lang: [extra keywords]}
 1: {"ja": ["所在地", "住所", "ホテルの場所", "どこにありますか"], "ko": ["위치", "주소", "어디에 있", "어디인가요"], "pt-BR": ["localização", "localizacao", "endereço", "endereco", "onde fica", "onde está", "onde esta"]},
 2: {"ja": ["フロント", "受付", "受付時間", "対応時間"], "ko": ["프런트", "프론트", "리셉션", "접수"], "pt-BR": ["recepção", "recepcao", "atendimento da recepção"]},
 3: {"ja": ["客室数", "何室", "部屋数"], "ko": ["객실 수", "몇 실", "객실은 몇"], "pt-BR": ["quantos quartos", "número de quartos", "numero de quartos"]},
 4: {"ja": ["客室タイプ", "部屋タイプ", "シングル", "ダブル", "ツイン", "ファミリー", "部屋の種類"], "ko": ["객실 종류", "객실 타입", "싱글", "더블", "트윈", "패밀리", "방 종류"], "pt-BR": ["tipos de quarto", "tipo de quarto", "solteiro", "casal", "família", "familia"]},
 5: {"ja": ["禁煙", "喫煙", "タバコ", "たばこ", "煙草"], "ko": ["금연", "흡연", "담배"], "pt-BR": ["fumar", "fumantes", "cigarro"]},
 6: {"ja": ["チェックイン", "入室", "到着時間"], "ko": ["체크인", "입실"], "pt-BR": ["entrada", "horário de entrada", "horario de entrada"], "any": ["check-in", "checkin"]},
 7: {"ja": ["チェックアウト", "退室", "出発時間"], "ko": ["체크아웃", "퇴실"], "pt-BR": ["horário de saída", "horario de saida"], "any": ["check-out", "checkout"]},
 8: {"ja": ["アーリー", "早めのチェックイン", "早く到着", "早い時間", "午前中にチェックイン"], "ko": ["얼리 체크인", "일찍 체크인", "일찍 도착", "빨리 체크인", "이른 체크인"], "pt-BR": ["check-in antecipado", "chegar mais cedo", "entrada antecipada", "chegar antes", "antecipado"]},
 9: {"ja": ["レイトチェックアウト", "遅いチェックアウト", "チェックアウトを遅", "延長", "遅らせ"], "ko": ["레이트 체크아웃", "늦은 체크아웃", "체크아웃 연장", "늦게 체크아웃", "연장"], "pt-BR": ["check-out tardio", "late check-out", "saída tardia", "sair mais tarde", "estender", "prorrogar"]},
 10: {"ja": ["深夜", "夜遅く", "夜中", "遅い時間に到着", "夜間"], "ko": ["심야", "늦은 밤", "새벽", "밤늦게", "늦게 도착"], "pt-BR": ["madrugada", "tarde da noite", "chegar à noite", "chegar tarde", "chegada tardia"]},
 11: {"ja": ["設備", "備品", "アメニティ", "エアコン", "テレビ", "冷蔵庫", "ケトル", "ドライヤー", "バスルーム"], "ko": ["시설", "비품", "어메니티", "에어컨", "텔레비전", "냉장고", "주전자", "드라이어", "욕실"], "pt-BR": ["comodidades", "equipamentos", "amenidades", "ar-condicionado", "ar condicionado", "televisão", "geladeira", "frigobar", "secador", "chaleira", "banheiro"]},
 12: {"ja": ["タオル", "バスタオル"], "ko": ["수건", "타월"], "pt-BR": ["toalha", "toalhas"]},
 13: {"ja": ["ワイファイ", "インターネット", "ネット環境", "無線LAN"], "ko": ["와이파이", "인터넷", "무선 인터넷"], "pt-BR": ["internet", "rede sem fio"], "any": ["wifi", "wi-fi"]},
 14: {"ja": ["パスワード", "接続方法", "ネットワーク名", "つなぎ方"], "ko": ["비밀번호", "접속", "연결 방법", "네트워크 이름"], "pt-BR": ["senha", "conectar", "como conectar", "nome da rede"], "any": ["ssid"]},
 15: {"ja": ["ペット", "犬を", "猫を", "犬と", "猫と", "犬連れ", "動物", "同伴"], "ko": ["반려동물", "애완동물", "강아지", "고양이", "동물", "펫"], "pt-BR": ["pet", "animais", "cachorro", "gato", "animal de estimação", "animal de estimacao"]},
 16: {"ja": ["朝食", "朝ごはん", "朝ご飯", "朝食付き"], "ko": ["조식", "아침 식사", "아침식사"], "pt-BR": ["café da manhã", "cafe da manha", "desjejum"]},
 17: {"ja": ["朝食時間", "朝食の時間", "朝食は何時", "朝食の営業"], "ko": ["조식 시간", "아침 몇 시", "조식 운영", "조식은 몇 시"], "pt-BR": ["horário do café", "horario do cafe", "que horas é o café", "que horas e o cafe"]},
 18: {"ja": ["朝食料金", "朝食の値段", "朝食はいくら", "朝食代", "朝食の価格", "朝食の費用"], "ko": ["조식 요금", "조식 가격", "조식은 얼마", "조식 비용"], "pt-BR": ["preço do café", "preco do cafe", "quanto custa o café", "quanto custa o cafe", "valor do café", "valor do cafe"]},
 19: {"ja": ["料理", "メニュー", "和食", "洋食", "朝食の内容", "何が出"], "ko": ["음식", "메뉴", "일식", "양식", "조식 메뉴"], "pt-BR": ["cardápio", "cardapio", "menu", "pratos", "o que serve", "comida"]},
 20: {"ja": ["ベジタリアン", "菜食", "ヴィーガン", "ビーガン", "アレルギー", "食物アレルギー"], "ko": ["채식", "비건", "알레르기", "채식주의"], "pt-BR": ["vegetariano", "vegetariana", "vegano", "vegana", "alergia", "alérgico", "intolerância", "sem glúten", "sem gluten"]},
 21: {"ja": ["駐車場", "駐車", "車で", "自家用車", "パーキング"], "ko": ["주차장", "주차", "자동차", "차를 가져"], "pt-BR": ["estacionamento", "vaga", "vagas", "estacionar"]},
 22: {"ja": ["満車", "満員", "空きがない", "停められない"], "ko": ["만차", "자리가 없", "꽉 찼"], "pt-BR": ["lotado", "cheio", "sem vaga", "sem vagas", "lotação"]},
 23: {"ja": ["ホテルまでの行き方", "ホテルまでどのくらい", "ホテルまでの所要時間", "駅からホテル", "タクシー"], "ko": ["호텔까지", "가는 방법", "얼마나 걸", "소요 시간", "택시"], "pt-BR": ["como chegar", "quanto tempo", "até o hotel", "ate o hotel", "táxi", "taxi", "trajeto"]},
 24: {"ja": ["バス停", "バス", "停留所"], "ko": ["버스 정류장", "버스", "정류장"], "pt-BR": ["ponto de ônibus", "ponto de onibus", "ônibus", "onibus", "parada de ônibus"]},
 25: {"ja": ["地下鉄", "最寄り駅", "最寄駅", "電車"], "ko": ["지하철", "전철", "가까운 역"], "pt-BR": ["metrô", "metro", "estação", "estacao", "trem"]},
 26: {"ja": ["キャンセル", "取り消し", "キャンセル可能"], "ko": ["취소", "예약 취소", "취소 가능"], "pt-BR": ["cancelar", "cancelamento", "posso cancelar"]},
 27: {"ja": ["キャンセル料", "キャンセル料金", "キャンセル規定", "キャンセルポリシー", "何パーセント", "無料キャンセル", "いつまで無料"], "ko": ["취소 수수료", "취소 규정", "취소 정책", "수수료"], "pt-BR": ["taxa de cancelamento", "multa", "política de cancelamento", "politica de cancelamento", "percentual", "cancelamento gratuito", "cancelar sem custo"]},
 28: {"ja": ["予約変更", "予約の変更", "日程変更", "日程を変更", "日にちを変え"], "ko": ["예약 변경", "일정 변경", "날짜 변경", "변경 가능"], "pt-BR": ["alterar reserva", "alterar a reserva", "mudar a data", "mudar reserva", "alteração", "trocar a data", "remarcar"]},
 29: {"ja": ["体調", "病気", "具合が悪", "救急", "気分が悪", "怪我", "けが", "熱が"], "ko": ["몸이 아", "아프", "응급", "컨디션", "다쳤", "열이"], "pt-BR": ["passar mal", "doente", "mal-estar", "emergência médica", "emergencia medica", "machuquei", "febre"]},
 30: {"ja": ["火災", "火事", "煙", "緊急", "犯罪", "危険", "避難", "非常口"], "ko": ["화재", "불이야", "연기", "긴급", "범죄", "위험", "대피", "비상구"], "pt-BR": ["incêndio", "incendio", "fogo", "emergência", "emergencia", "crime", "perigo", "evacuar", "saída de emergência"]},
}
EXCLUDE = {  # scope guards: if the question has these, this FAQ is NOT used
 18: {"ja": ["子供", "こども", "小学生", "幼児", "赤ちゃん", "キッズ", "宿泊者以外"], "ko": ["어린이", "아이", "유아", "아동", "키즈", "아기"], "pt-BR": ["criança", "crianca", "crianças", "bebê", "bebe", "infantil", "filho"]},
 21: {"ja": ["充電", "EV", "電気自動車", "大型", "バイク", "トラック", "キャンピングカー", "高さ"], "ko": ["충전", "전기차", "대형", "오토바이", "캠핑카", "트럭"], "pt-BR": ["carregar", "carregador", "elétrico", "eletrico", "moto", "caminhão", "caminhao", "motorhome", "trailer"]},
 23: {"ja": ["空港"], "ko": ["공항"], "pt-BR": ["aeroporto"], "any": ["airport"]},
 24: {"ja": ["空港バス", "リムジン"], "ko": ["공항버스", "리무진"], "pt-BR": ["ônibus do aeroporto", "onibus do aeroporto"]},
}


# "a+b" = compound keyword: matches only when BOTH words appear (topic word + intent word).
COMPOUND = {
 1: {"ko": ["호텔+주소","숙소+주소","호텔+어디","숙소+어디"], "pt-BR": ["hotel+onde","hospedagem+onde","pousada+onde"]},
 2: {"ja": ["フロント+夜","フロント+何時","フロント+開い","フロント+いつまで","受付+何時"], "ko": ["프런트+밤","프런트+몇 시","프런트+열","프런트+언제","프론트+밤"], "pt-BR": ["recepcao+noite","recepcao+horas","recepcao+aberta","recepcao+funciona"]},
 3: {"ja": ["何部屋","部屋数","客室+いくつ","部屋+全部で"], "ko": ["객실+몇 개","객실+전부","객실+총","방+몇 개","객실+몇 실"], "pt-BR": ["quartos+total","numero de quartos","quantas unidades"]},
 5: {"ja": ["吸って","タバコ+吸","喫煙+できる"], "ko": ["담배+피","흡연+가능","피워도"], "pt-BR": ["fumar+quarto","fumar+posso","cigarro+quarto"]},
 6: {"ja": ["チェックイン+何時","チェックイン+時間","チェックイン+いつ","部屋に入れる+何時"], "ko": ["체크인+몇 시","체크인+시간","체크인+언제","체크인+가능"], "pt-BR": ["checkin+horario","checkin+horas","checkin+quando","checkin+que horas","checkin+a partir"]},
 7: {"ja": ["チェックアウト+何時","チェックアウト+時間","チェックアウト+いつ","チェックアウト+まで"], "ko": ["체크아웃+몇 시","체크아웃+시간","체크아웃+언제","체크아웃+까지"], "pt-BR": ["checkout+horario","checkout+horas","checkout+quando","checkout+que horas","checkout+ate"]},
 8: {"ja": ["早く着","早く到着","早めに","チェックイン+早","午前+チェックイン"], "ko": ["일찍+도착","일찍+체크인","빨리+체크인","먼저+방","일찍+들어"], "pt-BR": ["chegar cedo","antes do horario","antecipad","chegada antecipada","entrar no quarto antes"]},
 9: {"ja": ["チェックアウト+遅","チェックアウト+延","出る時間+遅","退室時間+遅","チェックアウト+ゆっくり"], "ko": ["체크아웃+늦","체크아웃+연장","체크아웃+늦출","퇴실+늦"], "pt-BR": ["checkout+tarde","checkout+estender","sair mais tarde","sair depois","checkout+prorrogar"]},
 10: {"ja": ["夜+着く","夜+到着","遅れて+着","遅く+着","遅い到着"], "ko": ["연착+도착","늦게+도착","밤+도착","새벽+도착"], "pt-BR": ["chegar de madrugada","chegar tarde","chegar a noite","chegar de noite","chegada a noite","voo atrasou"]},
 14: {"ja": ["wifi+つな","wifi+繋","wifi+接続","wifi+パスワード","wifi+ネットワーク","wifi+方法"], "ko": ["wifi+비밀번호","wifi+접속","wifi+연결","wifi+방법","와이파이+비밀번호","와이파이+접속","와이파이+연결"], "pt-BR": ["wifi+senha","wifi+conect","wifi+como","wifi+rede","wifi password"]},
 17: {"ja": ["朝食+何時","朝食+時間","朝食+いつ","朝食+やって","朝食+営業","朝ごはん+何時"], "ko": ["조식+몇 시","조식+시간","조식+언제","아침+몇 시","조식+운영"], "pt-BR": ["cafe+horas","cafe+horario","cafe+servido","cafe+que horas","cafe+ate"]},
 18: {"ja": ["朝食+いくら","朝食+料金","朝食+値段","朝食+価格","朝食+費用","朝ごはん+いくら"], "ko": ["조식+얼마","조식+요금","조식+가격","조식+값","조식+비용"], "pt-BR": ["cafe+quanto","cafe+preco","cafe+valor","cafe+custa","cafe+pagar","cafe+cobr"]},
 19: {"ja": ["朝食+どんな","朝食+何が","朝食+内容","朝食+食べられ","朝食+メニュー"], "ko": ["조식+어떤","조식+메뉴","조식+음식","조식+뭐","아침+메뉴"], "pt-BR": ["cafe+comer","cafe+cardapio","cafe+serve","cafe+opcoes","cafe+que tem"]},
 22: {"ja": ["駐車場+いっぱい","駐車場+埋まっ","駐車場+停められ","駐車場+空いてい"], "ko": ["주차+자리","주차장+자리","주차+꽉","주차+만"], "pt-BR": ["estacionamento+sem vaga","estacionamento+lotad","estacionamento+cheio","vagas+esgotad"]},
 27: {"ja": ["キャンセル+料金","キャンセル+いくら","キャンセル+パーセント","キャンセル+お金","キャンセル+払","キャンセル+かかり","キャンセル+日前","キャンセル+手数料"], "ko": ["취소+수수료","취소+얼마","취소+요금","취소+위약","취소+일 전"], "pt-BR": ["cancel+quanto","cancel+pago","cancel+pagar","cancel+taxa","cancel+cobr","cancel+custo","cancel+dias antes","cancel+multa","cancel+perco"]},
 28: {"ja": ["予約+変更","日程+変更","宿泊日+変更","日にち+変更","予約+変え","日程+ずら"], "ko": ["예약+변경","날짜+변경","일정+변경","예약+바꿀"], "pt-BR": ["reserva+alterar","reserva+mudar","data+alterar","data+mudar","remarcar"]},
}
LUGGAGE = {"ja": ["荷物","預か","預け"], "ko": ["짐","맡"], "pt-BR": ["bagagem","mala","malas","guardar"]}
for _i in (6, 7, 8, 9, 10): EXCLUDE[_i] = LUGGAGE

# Words that are too broad to identify one FAQ (they cause wrong answers to unregistered questions).
GENERIC = {"場所","部屋","到着","何時から","何時まで","いくら","値段","空き","営業時間","変更","객실","몇 개","가격","얼마","자리","변경","운영 시간",
           "horas","horário","entrada","saída","rede","ponto","quantos","quartos","preço","familiar","animal","instalações","mais cedo","comida","culinária","quanto custa","fica onde"}

def classify(kw):
    if kw in GENERIC: return None
    if re.search(r"\d", kw): return None                     # numerals in keywords were hotel-specific (times/prices)
    if HANGUL.search(kw): return "ko"
    if CJK.search(kw): return "ja"
    if kw.lower() in ANY_LATIN: return "any"
    return "pt-BR"

def uniq(seq):
    seen, out = set(), []
    for x in seq:
        k = x.lower()
        if k not in seen: seen.add(k); out.append(x)
    return out

def once(pattern, repl, text, hotel, fid, lang):
    new, n = re.subn(pattern, repl, text)
    assert n == 1, f"{hotel} faq {fid} {lang}: pattern {pattern!r} matched {n} times in {text!r}"
    return new

TIME_JA = r"\d+時(?:\d+分)?"; TIME_KO = r"오전 \d+시(?: \d+분)?"; TIME_PT = r"\d+h(?:\d+)?"
MONEY = "{{money:%s.%s:%s.currency}}"

def templatize(h, hotel, fid, lang, text, d):
    t = text
    if fid == 3:
        n = str(d["rooms"]["count"])
        t = once(rf"(?<!\d){n}(?!\d)", "{{rooms.count}}", t, hotel, fid, lang)
    elif fid == 6:
        pat = {"ja": r"\d+時", "ko": r"오후 \d+시", "pt-BR": r"\d+h"}[lang]
        t = once(pat, "{{check_in}}", t, hotel, fid, lang)
    elif fid == 7:
        pat = {"ja": r"午前\d+時", "ko": r"오전 \d+시", "pt-BR": r"\d+h da manhã"}[lang]
        t = once(pat, "{{check_out}}", t, hotel, fid, lang)
    elif fid == 14:
        t = once(r"「" + re.escape(d["wifi"]["ssid"]) + r"」", "「{{wifi.ssid}}」", t, hotel, fid, lang)
    elif fid == 17:
        pat = {"ja": rf"({TIME_JA})から({TIME_JA})まで", "ko": rf"({TIME_KO})부터 ({TIME_KO})까지", "pt-BR": rf"das ({TIME_PT}) às ({TIME_PT})"}[lang]
        rep = {"ja": "{{breakfast.start}}から{{breakfast.end}}まで", "ko": "{{breakfast.start}}부터 {{breakfast.end}}까지", "pt-BR": "das {{breakfast.start}} às {{breakfast.end}}"}[lang]
        t = once(pat, rep, t, hotel, fid, lang)
    elif fid == 18:
        pat = {"ja": r"[\d,]+(?:円|ウォン|レアル)", "ko": r"[\d,]+(?:엔|원|헤알)", "pt-BR": r"(?:R\$ \d+|[\d.]+ (?:ienes|wones))"}[lang]
        t = once(pat, MONEY % ("breakfast", "adult_price", "breakfast"), t, hotel, fid, lang)
    elif fid == 21:
        n = str(d["parking"]["spaces"])
        pat = {"ja": rf"{n}台", "ko": rf"{n}대", "pt-BR": rf"(?<!\d){n} vagas"}[lang]
        rep = {"ja": "{{parking.spaces}}台", "ko": "{{parking.spaces}}대", "pt-BR": "{{parking.spaces}} vagas"}[lang]
        t = once(pat, rep, t, hotel, fid, lang)
        if d["parking"]["price"] > 0:
            pat = {"ja": r"[\d,]+ウォン", "ko": r"[\d,]+원", "pt-BR": r"[\d.]+ wones"}[lang]
            t = once(pat, MONEY % ("parking", "price", "parking"), t, hotel, fid, lang)
    return t

CONTACT = {
 "demo-hotel": {"whatsapp": "81750000000", "email": "staff@demo-hotel.example"},
 "haneul-guesthouse": {"whatsapp": "", "email": "staff@haneul-guesthouse.example"},
 "pousada-sol-bonito": {"whatsapp": "556700000000", "email": "staff@pousada-sol.example"},
}

def main():
    for hid in HOTELS:
        d = json.loads((SRC / f"data/hotels/{hid}.json").read_text(encoding="utf-8"))
        out = pathlib.Path(DST / "data/hotels" / hid); out.mkdir(parents=True, exist_ok=True)
        faq_in = d.pop("faq")
        # ---- hotel.json
        hotel = {"schema_version": 2}
        for k, v in d.items():
            if k == "schema_version": continue
            if k in ("name", "address"):
                v = {("pt-BR" if l == "pt" else l): s for l, s in v.items()}
            hotel[k] = v
        c = dict(hotel["contact"]); c.update({"whatsapp": CONTACT[hid]["whatsapp"], "email": CONTACT[hid]["email"]})
        if "wifi" in hotel and "credential_delivery" in hotel["wifi"]:
            hotel["wifi"] = {("access_method" if k == "credential_delivery" else k): v for k, v in hotel["wifi"].items()}
        hotel["last_updated"] = "2026-12-19"
        hotel["contact"] = {"phone": c["public_phone"], "whatsapp": c["whatsapp"], "email": c["email"], "front_desk_hours": c["front_desk_hours"]}
        (out / "hotel.json").write_text(json.dumps(hotel, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        # ---- faq.json
        faq_out = []
        for item in faq_in:
            fid = item["id"]
            q = {("pt-BR" if l == "pt" else l): s for l, s in item["q"].items()}
            a = {}
            for l, s in item["a"].items():
                lang = "pt-BR" if l == "pt" else l
                a[lang] = templatize(d, hid, fid, lang, s, d)
            kws = {"ja": [], "ko": [], "pt-BR": [], "any": []}
            for kw in item["keywords"]:
                lang = classify(kw)
                if lang: kws[lang].append(kw)
            for lang, extra in EXTRA.get(fid, {}).items(): kws[lang].extend(extra)
            for lang, extra in COMPOUND.get(fid, {}).items(): kws[lang].extend(extra)
            if fid == 14: kws["any"] = [k for k in kws["any"] if k.lower().replace("-", "") != "wifi"]   # 13 owns plain "wifi"
            kws = {l: uniq(v) for l, v in kws.items()}
            entry = {"id": fid, "cat": item["cat"], "critical": (item["cat"] in CRITICAL_CATS) or (fid in CRITICAL_IDS), "q": q, "a": a, "keywords": kws}
            if fid in EXCLUDE:
                entry["exclude"] = {l: v for l, v in EXCLUDE[fid].items()}
            faq_out.append(entry)
        faq = {"schema_version": 2, "hotel_id": hid, "faq": faq_out}
        (out / "faq.json").write_text(json.dumps(faq, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    manifest = {"schema_version": 2, "default_hotel_id": "demo-hotel", "hotels": HOTELS}
    (DST / "data/hotels/manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("migrated", HOTELS)
main()
