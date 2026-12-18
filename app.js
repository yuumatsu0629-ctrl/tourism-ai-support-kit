/* AUTONOMOUS ONE · Tourism AI Support Kit v0.1
 * Offline, rule-based FAQ prototype. No API, server, booking connection or analytics.
 * All facility data is fictional demo content. Do not use for a real hotel as-is.
 */
"use strict";

const FAQ = [
 {id:1,cat:"basic",q:{ja:"ホテルの所在地はどこですか？",ko:"호텔은 어디에 있나요?",pt:"Onde fica o hotel?"},a:{
 ja:"当ホテルは、京都府京都市中央区桜町1-2-3にございます。",
 ko:"저희 호텔은 일본 교토부 교토시 주오구 사쿠라마치 1-2-3에 위치하고 있습니다.",
 pt:"Nosso hotel está localizado em 1-2-3 Sakuramachi, Chuo-ku, Kyoto, Japão."},k:["所在地","住所","場所","위치","주소","localização","endereço","fica onde"]},
 {id:2,cat:"basic",q:{ja:"フロントは何時まで営業していますか？",ko:"프런트 데스크는 몇 시까지 운영하나요?",pt:"Até que horas a recepção funciona?"},a:{
 ja:"フロントは24時間対応しております。いつでもお気軽にお問い合わせください。",
 ko:"프런트 데스크는 24시간 운영됩니다. 언제든지 편하게 문의해 주세요.",
 pt:"A recepção funciona 24 horas. Fique à vontade para entrar em contato a qualquer momento."},k:["フロント","受付","営業時間","24時間","프런트","리셉션","운영 시간","recepção","horário","24 horas"]},
 {id:3,cat:"basic",q:{ja:"ホテルには何室ありますか？",ko:"호텔 객실은 몇 개 있나요?",pt:"Quantos quartos o hotel tem?"},a:{ja:"当ホテルには、全部で30室の客室がございます。",ko:"저희 호텔에는 총 30개의 객실이 있습니다.",pt:"Nosso hotel possui um total de 30 quartos."},k:["客室数","何室","部屋","객실","몇 개","quartos","quantos"]},
 {id:4,cat:"basic",q:{ja:"どのような客室がありますか？",ko:"어떤 객실 유형이 있나요?",pt:"Quais tipos de quartos estão disponíveis?"},a:{ja:"シングルルーム、ダブルルーム、ツインルーム、ファミリールームをご用意しております。",ko:"싱글룸, 더블룸, 트윈룸, 패밀리룸을 준비하고 있습니다.",pt:"Oferecemos quartos individuais, de casal, twin e familiares."},k:["客室タイプ","部屋タイプ","シングル","ダブル","ツイン","ファミリー","객실 종류","싱글룸","더블룸","트윈룸","quartos individuais","quarto de casal","twin","familiar"]},
 {id:5,cat:"basic",q:{ja:"ホテル内は禁煙ですか？",ko:"호텔 전체가 금연인가요?",pt:"É permitido fumar no hotel?"},a:{ja:"はい。当ホテルは全館禁煙です。ご理解とご協力をお願いいたします。",ko:"네. 저희 호텔은 건물 전체가 금연 구역입니다. 고객님의 이해와 협조를 부탁드립니다.",pt:"Sim. É proibido fumar em todas as áreas do hotel. Agradecemos sua compreensão e colaboração."},k:["禁煙","タバコ","喫煙","금연","흡연","담배","fumar","cigarro","não fumante"]},
 {id:6,cat:"checkin",q:{ja:"チェックインは何時からですか？",ko:"체크인은 몇 시부터 가능한가요?",pt:"A partir de que horas posso fazer o check-in?"},a:{ja:"チェックインは15時から可能です。",ko:"체크인은 오후 3시부터 가능합니다.",pt:"O check-in está disponível a partir das 15h."},k:["チェックイン","到着","何時から","체크인","입실","check-in","entrada","horas"]},
 {id:7,cat:"checkin",q:{ja:"チェックアウトは何時までですか？",ko:"체크아웃은 몇 시까지인가요?",pt:"Até que horas devo fazer o check-out?"},a:{ja:"チェックアウトは午前11時までにお願いいたします。",ko:"체크아웃은 오전 11시까지 부탁드립니다.",pt:"O check-out deve ser realizado até as 11h da manhã."},k:["チェックアウト","退室","何時まで","체크아웃","퇴실","check-out","saída"]},
 {id:8,cat:"checkin",q:{ja:"早めにチェックインできますか？",ko:"얼리 체크인이 가능한가요?",pt:"É possível fazer check-in antecipado?"},a:{ja:"アーリーチェックインは空室状況によって対応可能です。事前にフロントまでお問い合わせください。",ko:"얼리 체크인은 객실 상황에 따라 가능합니다. 사전에 프런트 데스크로 문의해 주세요.",pt:"O check-in antecipado pode ser possível, dependendo da disponibilidade dos quartos. Consulte a recepção com antecedência."},k:["早め","アーリー","10時","早いチェックイン","얼리","일찍","antecipado","mais cedo"]},
 {id:9,cat:"checkin",q:{ja:"チェックアウトを遅らせることはできますか？",ko:"레이트 체크아웃이 가능한가요?",pt:"É possível fazer check-out tardio?"},a:{ja:"レイトチェックアウトは追加料金が発生します。ご希望の場合はフロントまでお問い合わせください。",ko:"레이트 체크아웃은 추가 요금이 발생합니다. 원하시는 경우 프런트 데스크로 문의해 주세요.",pt:"O check-out tardio está sujeito a uma taxa adicional. Caso tenha interesse, consulte a recepção."},k:["遅いチェックアウト","レイト","延長","늦은 체크아웃","레이트","연장","tardio","estender"]},
 {id:10,cat:"checkin",q:{ja:"深夜でもチェックインできますか？",ko:"늦은 밤에도 체크인할 수 있나요?",pt:"Posso fazer check-in durante a madrugada?"},a:{ja:"はい。フロントは24時間対応しておりますので、深夜でもチェックインが可能です。",ko:"네. 프런트 데스크는 24시간 운영되므로 늦은 밤에도 체크인하실 수 있습니다.",pt:"Sim. Como a recepção funciona 24 horas, você pode fazer o check-in mesmo durante a madrugada."},k:["深夜","夜中","夜遅く","심야","늦은 밤","새벽","madrugada","tarde da noite"]},
 {id:11,cat:"room",q:{ja:"客室にはどのような設備がありますか？",ko:"객실에는 어떤 시설이 있나요?",pt:"Quais itens e instalações há nos quartos?"},a:{ja:"客室にはエアコン、テレビ、冷蔵庫、電気ケトル、ドライヤー、専用バスルームを備えております。",ko:"객실에는 에어컨, TV, 냉장고, 전기 주전자, 헤어드라이어 및 전용 욕실이 마련되어 있습니다.",pt:"Os quartos possuem ar-condicionado, televisão, geladeira, chaleira elétrica, secador de cabelo e banheiro privativo."},k:["設備","備品","エアコン","テレビ","冷蔵庫","ケトル","ドライヤー","시설","비품","에어컨","냉장고","헤어드라이어","instalações","ar-condicionado","geladeira","secador"]},
 {id:12,cat:"room",q:{ja:"タオルは用意されていますか？",ko:"수건이 제공되나요?",pt:"Há toalhas disponíveis?"},a:{ja:"はい。客室にはタオルをご用意しております。",ko:"네. 객실에 수건이 준비되어 있습니다.",pt:"Sim. Disponibilizamos toalhas nos quartos."},k:["タオル","수건","toalhas"]},
 {id:13,cat:"room",q:{ja:"Wi-Fiは利用できますか？",ko:"Wi-Fi를 이용할 수 있나요?",pt:"O hotel oferece Wi-Fi?"},a:{ja:"はい。客室とロビーで無料Wi-Fiをご利用いただけます。",ko:"네. 객실과 로비에서 무료 Wi-Fi를 이용하실 수 있습니다.",pt:"Sim. Oferecemos Wi-Fi gratuito nos quartos e no saguão."},k:["wifi","wi-fi","ワイファイ","인터넷","무선 인터넷","internet","rede"]},
 {id:14,cat:"room",q:{ja:"Wi-Fiの接続方法を教えてください。",ko:"Wi-Fi 접속 방법을 알려 주세요.",pt:"Como faço para me conectar ao Wi-Fi?"},a:{ja:"Wi-Fiのネットワーク名は「AO-Demo-Guest」、パスワードは「Demo2026!」です。ネットワークを選択してパスワードを入力してください。※デモ専用の架空情報であり、実際には接続できません。",ko:"Wi-Fi 네트워크 이름은 「AO-Demo-Guest」이며, 비밀번호는 「Demo2026!」입니다. 해당 네트워크를 선택한 후 비밀번호를 입력해 주세요. ※데모용 가상 정보이며 실제로 연결되지 않습니다.",pt:"O nome da rede Wi-Fi é 「AO-Demo-Guest」 e a senha é 「Demo2026!」. Selecione a rede e digite a senha para se conectar. ※São dados fictícios de demonstração; a conexão real não está disponível."},k:["wifi password","パスワード","接続","ssid","senha","비밀번호","접속","연결 방법"]},
 {id:15,cat:"room",q:{ja:"ペットと一緒に宿泊できますか？",ko:"반려동물과 함께 숙박할 수 있나요?",pt:"Posso me hospedar com meu animal de estimação?"},a:{ja:"ペットの宿泊に関する情報は現在確認できておりません。恐れ入りますが、フロントまでお問い合わせください。",ko:"반려동물 동반 숙박 가능 여부는 현재 확인되지 않았습니다. 번거로우시겠지만 프런트 데스크로 문의해 주세요.",pt:"Ainda não temos informações confirmadas sobre a hospedagem com animais de estimação. Por favor, entre em contato com a recepção."},k:["ペット","犬","猫","動物","반려동물","애완동물","강아지","고양이","animal","pet","cachorro","gato"]},
 {id:16,cat:"food",q:{ja:"朝食はありますか？",ko:"조식이 제공되나요?",pt:"O hotel oferece café da manhã?"},a:{ja:"はい。1階のレストランで朝食ビュッフェをご提供しております。",ko:"네. 1층 레스토랑에서 조식 뷔페를 제공하고 있습니다.",pt:"Sim. Oferecemos café da manhã em estilo buffet no restaurante do primeiro andar."},k:["朝食","朝ごはん","조식","아침 식사","café da manhã","cafe da manha","buffet"]},
 {id:17,cat:"food",q:{ja:"朝食は何時から何時までですか？",ko:"조식은 몇 시부터 몇 시까지인가요?",pt:"Qual é o horário do café da manhã?"},a:{ja:"朝食の営業時間は7時から10時までです。",ko:"조식 운영 시간은 오전 7시부터 오전 10시까지입니다.",pt:"O café da manhã é servido das 7h às 10h."},k:["朝食時間","朝食 何時","7時","10時","조식 시간","아침 몇 시","horário café","horario cafe","7h","10h"]},
 {id:18,cat:"food",q:{ja:"朝食の料金はいくらですか？",ko:"조식 요금은 얼마인가요?",pt:"Quanto custa o café da manhã?"},a:{ja:"朝食料金は大人1名様につき1,500円です。予約プランに朝食が含まれているかどうかは、ご予約内容をご確認ください。",ko:"조식 요금은 성인 1인당 1,500엔입니다. 예약 상품에 조식이 포함되어 있는지는 예약 내용을 확인해 주세요.",pt:"O café da manhã custa 1.500 ienes por adulto. Verifique os detalhes da sua reserva para saber se essa refeição está incluída no seu pacote."},k:["朝食料金","いくら","値段","1,500","1500","조식 요금","가격","얼마","quanto custa","preço","1.500"]},
 {id:19,cat:"food",q:{ja:"朝食にはどのような料理がありますか？",ko:"조식에는 어떤 음식이 있나요?",pt:"Que tipos de comida são servidos no café da manhã?"},a:{ja:"朝食はビュッフェ形式で、和食と洋食をご用意しております。",ko:"조식은 뷔페 형식으로 제공되며, 일본식과 서양식 메뉴가 준비되어 있습니다.",pt:"O café da manhã é servido em estilo buffet, com opções da culinária japonesa e ocidental."},k:["料理","メニュー","和食","洋食","음식","메뉴","일식","양식","comida","cardápio","culinária"]},
 {id:20,cat:"food",q:{ja:"ベジタリアン向けの料理はありますか？",ko:"채식 메뉴가 있나요?",pt:"Há opções vegetarianas?"},a:{ja:"ベジタリアン向けメニューの提供については、現在確認できておりません。事前にフロントまでお問い合わせください。",ko:"채식 메뉴 제공 여부는 현재 확인되지 않았습니다. 사전에 프런트 데스크로 문의해 주세요.",pt:"Ainda não temos informações confirmadas sobre a disponibilidade de opções vegetarianas. Consulte a recepção com antecedência."},k:["ベジタリアン","菜食","アレルギー","채식","알레르기","vegetariano","vegetariana","alergia"]},
 {id:21,cat:"parking",q:{ja:"駐車場はありますか？",ko:"주차장이 있나요?",pt:"O hotel tem estacionamento?"},a:{ja:"はい。無料駐車場を10台分ご用意しております。先着順でのご利用となり、予約はできません。",ko:"네. 무료 주차 공간 10대를 운영하고 있습니다. 선착순으로 이용 가능하며 예약은 불가능합니다.",pt:"Sim. Temos estacionamento gratuito com 10 vagas. O uso é por ordem de chegada e não é possível fazer reservas."},k:["駐車場","駐車","車","주차장","주차","자동차","estacionamento","carro","vagas"]},
 {id:22,cat:"parking",q:{ja:"駐車場が満車の場合はどうすればよいですか？",ko:"주차장이 만차이면 어떻게 해야 하나요?",pt:"O que faço se o estacionamento estiver lotado?"},a:{ja:"駐車場が満車の場合は、フロントまでご相談ください。",ko:"주차장이 만차인 경우 프런트 데스크로 문의해 주세요.",pt:"Se o estacionamento estiver lotado, entre em contato com a recepção para receber orientações."},k:["満車","空き","주차 만차","자리","lotado","cheio"]},
 {id:23,cat:"transport",q:{ja:"京都駅からホテルまでどのくらいかかりますか？",ko:"교토역에서 호텔까지 얼마나 걸리나요?",pt:"Quanto tempo leva da estação de Kyoto até o hotel?"},a:{ja:"京都駅からホテルまでは、タクシーで約15分です。交通状況によって所要時間は変わる場合があります。",ko:"교토역에서 호텔까지 택시로 약 15분 소요됩니다. 교통 상황에 따라 시간이 달라질 수 있습니다.",pt:"Da Estação de Kyoto até o hotel, o trajeto de táxi leva aproximadamente 15 minutos. O tempo pode variar conforme as condições do trânsito."},k:["京都駅","교토역","estação de kyoto","estacao de kyoto","택시","タクシー"]},
 {id:24,cat:"transport",q:{ja:"最寄りのバス停はどこですか？",ko:"가장 가까운 버스 정류장은 어디인가요?",pt:"Onde fica o ponto de ônibus mais próximo?"},a:{ja:"最寄りのバス停は「桜町停留所」で、ホテルから徒歩約3分です。",ko:"가장 가까운 버스 정류장은 「사쿠라마치 정류장」이며, 호텔에서 도보로 약 3분 거리에 있습니다.",pt:"O ponto de ônibus mais próximo é o 「Sakuramachi」, localizado a aproximadamente 3 minutos a pé do hotel."},k:["バス停","バス","停留所","버스 정류장","버스","정류장","ônibus","onibus","ponto"]},
 {id:25,cat:"transport",q:{ja:"最寄りの地下鉄駅はどこですか？",ko:"가장 가까운 지하철역은 어디인가요?",pt:"Qual é a estação de metrô mais próxima?"},a:{ja:"最寄りの地下鉄駅は「中央駅」で、ホテルから徒歩約8分です。",ko:"가장 가까운 지하철역은 「주오역」이며, 호텔에서 도보로 약 8분 거리에 있습니다.",pt:"A estação de metrô mais próxima é a 「Chuo」, localizada a aproximadamente 8 minutos a pé do hotel."},k:["地下鉄","駅","中央駅","지하철","역","metrô","metro","estação"]},
 {id:26,cat:"cancel",q:{ja:"予約をキャンセルできますか？",ko:"예약을 취소할 수 있나요?",pt:"Posso cancelar minha reserva?"},a:{ja:"はい。キャンセルは可能です。ただし、キャンセルする時期によって料金が発生する場合があります。予約時の条件もあわせてご確認ください。実際のキャンセル手続きはAIでは行えません。",ko:"네. 예약 취소가 가능합니다. 다만 취소 시점에 따라 취소 수수료가 발생할 수 있습니다. 예약 당시의 조건도 함께 확인해 주세요. 실제 취소 절차는 AI가 진행할 수 없습니다.",pt:"Sim. É possível cancelar a reserva. No entanto, poderá haver uma taxa de cancelamento dependendo da data do cancelamento. Verifique também as condições aplicáveis no momento da reserva. A IA não pode realizar o cancelamento."},k:["キャンセル","取り消し","취소","cancelar","cancelamento"]},
 {id:27,cat:"cancel",q:{ja:"キャンセル料金はいくらですか？",ko:"취소 수수료는 얼마인가요?",pt:"Qual é a taxa de cancelamento?"},a:{ja:"基本キャンセルポリシーは、宿泊日の7日前まで無料、6～3日前は30%、2日前～前日は50%、当日は80%、無断不泊は100%です。特別プランや予約サイト独自の条件がある場合は、予約時の条件が優先されます。",ko:"기본 취소 수수료는 숙박일 7일 전까지 무료, 6~3일 전 30%, 2일 전~전날 50%, 당일 80%, 사전 연락 없이 숙박하지 않은 경우 100%입니다. 특별 상품이나 예약 사이트의 별도 조건이 있는 경우 예약 당시의 조건이 우선 적용됩니다.",pt:"A política básica é: até 7 dias antes, gratuito; de 6 a 3 dias antes, 30%; de 2 dias até 1 dia antes, 50%; no dia da chegada, 80%; não comparecimento sem aviso, 100%. Se houver condições especiais ou regras próprias da plataforma, prevalecem as condições informadas no momento da reserva."},k:["キャンセル料","キャンセル料金","何パーセント","취소 수수료","수수료","taxa de cancelamento","multa","percentual"]},
 {id:28,cat:"cancel",q:{ja:"予約内容を変更できますか？",ko:"예약 내용을 변경할 수 있나요?",pt:"Posso alterar os dados da reserva?"},a:{ja:"予約内容の変更については、予約方法や予約プランによって異なります。予約確認書をご確認のうえ、予約サイトまたはフロントまでお問い合わせください。AIは予約変更を実行できません。",ko:"예약 변경 가능 여부는 예약 방법과 예약 상품에 따라 다릅니다. 예약 확인서를 확인하신 후 예약 사이트 또는 프런트 데스크로 문의해 주세요. AI는 예약 변경을 실행할 수 없습니다.",pt:"A possibilidade de alterar sua reserva depende da forma de reserva e do plano contratado. Consulte a confirmação da reserva e entre em contato com a plataforma de reservas ou com a recepção. A IA não pode realizar alterações."},k:["予約変更","変更","예약 변경","변경","alterar reserva","alteração"]},
 {id:29,cat:"emergency",q:{ja:"体調が悪くなった場合はどうすればよいですか？",ko:"몸이 아프면 어떻게 해야 하나요?",pt:"O que devo fazer se eu passar mal?"},a:{ja:"体調が悪くなった場合は、すぐにフロントまでご連絡ください。緊急の場合は119番に通報してください。",ko:"몸이 좋지 않으신 경우 즉시 프런트 데스크로 연락해 주세요. 응급 상황에서는 일본의 긴급 신고 번호인 119번으로 신고해 주세요.",pt:"Se você não estiver se sentindo bem, entre em contato imediatamente com a recepção. Em caso de emergência médica, ligue para 119, o número de emergência do Japão."},k:["体調","病気","具合","救急","몸","아프","응급","doente","passar mal","emergência médica","emergencia medica"]},
 {id:30,cat:"emergency",q:{ja:"火災や緊急事態が発生した場合はどうすればよいですか？",ko:"화재나 긴급 상황이 발생하면 어떻게 해야 하나요?",pt:"O que devo fazer em caso de incêndio ou emergência?"},a:{ja:"火災や緊急事態が発生した場合は、まずご自身の安全を確保し、避難してください。火災の場合は119番、犯罪や身の危険がある場合は110番に通報してください。安全な場所からフロントにもご連絡ください。",ko:"화재나 긴급 상황이 발생하면 먼저 자신의 안전을 확보하고 대피해 주세요. 화재 시에는 119번, 범죄나 신변의 위험이 있는 경우에는 110번으로 신고해 주세요. 안전한 장소에서 프런트 데스크에도 연락해 주세요.",pt:"Em caso de incêndio ou outra emergência, priorize sua segurança e evacue o local. Em caso de incêndio, ligue para 119. Em caso de crime ou ameaça à sua segurança, ligue para 110. Quando estiver em segurança, entre em contato também com a recepção."},k:["火災","火事","煙","緊急","犯罪","危険","화재","불","연기","긴급","범죄","위험","incêndio","incendio","fogo","emergência","emergencia","crime","perigo"]},
];

const UI = {
 ja:{subtitle:"Demo Hotel · Guest Support",demo:"DEMO",eyebrow:"GUEST ASSISTANT",welcomeTitle:"こんにちは。ご用件をお聞かせください。",welcomeText:"ホテルの設備・朝食・アクセスなどについてご案内します。",fictionalNotice:"これは架空ホテルのデモです。実在のホテル・予約・Wi-Fiには接続していません。",assistantName:"AO Guest Assistant",languageLabel:"言語",inputLabel:"メッセージ",inputPlaceholder:"メッセージを入力してください...",send:"送信",privacyNote:"個人情報・予約番号・カード情報は入力しないでください。",footerNote:"デモ専用・実際の予約操作はできません",hello:"こんにちは。チェックイン、朝食、Wi-Fiなどについてお気軽にご質問ください。",fallback:"申し訳ございません。登録情報から回答を確認できませんでした。正確なご案内のため、フロントスタッフへお問い合わせください。",handoff:"この手続きはAIでは実行できません。ホテルスタッフによる確認が必要です。フロントへお問い合わせください。",emergency:"緊急事態の場合は、まずご自身の安全を確保してください。火災は安全な場所へ避難して119番、犯罪や身の危険は安全を確保して110番へ通報してください。安全な場所からフロントにも連絡してください。",unsafe:"安全のため、個人情報・予約番号・パスワード・クレジットカード情報などは入力しないでください。",quick:["チェックイン","朝食料金","Wi-Fi","駐車場"]},
 ko:{subtitle:"Demo Hotel · 고객 지원",demo:"데모",eyebrow:"고객 안내 도우미",welcomeTitle:"안녕하세요. 무엇을 도와드릴까요?",welcomeText:"호텔 시설, 조식, 교통편 등에 대해 안내해 드립니다.",fictionalNotice:"이 호텔은 가상의 데모입니다. 실제 호텔·예약·Wi-Fi 시스템에 연결되어 있지 않습니다.",assistantName:"AO 고객 안내 도우미",languageLabel:"언어",inputLabel:"메시지",inputPlaceholder:"메시지를 입력해 주세요...",send:"전송",privacyNote:"개인정보·예약번호·카드 정보를 입력하지 마세요.",footerNote:"데모 전용 · 실제 예약 작업은 불가능합니다",hello:"안녕하세요. 체크인, 조식, Wi-Fi 등에 대해 편하게 질문해 주세요.",fallback:"죄송합니다. 등록된 정보에서 답변을 확인할 수 없습니다. 정확한 안내를 위해 프런트 직원에게 문의해 주세요.",handoff:"이 절차는 AI가 실행할 수 없습니다. 호텔 직원의 확인이 필요합니다. 프런트에 문의해 주세요.",emergency:"긴급 상황에서는 먼저 자신의 안전을 확보하세요. 화재 시 안전한 장소로 대피한 후 119번, 범죄나 신변의 위험이 있을 때는 안전을 확보하고 110번으로 신고하세요. 안전한 장소에서 프런트에도 연락해 주세요.",unsafe:"안전을 위해 개인정보·예약번호·비밀번호·신용카드 정보 등을 입력하지 마세요.",quick:["체크인","조식 요금","Wi-Fi","주차"]},
 pt:{subtitle:"Demo Hotel · Atendimento ao hóspede",demo:"DEMO",eyebrow:"ASSISTENTE DO HÓSPEDE",welcomeTitle:"Olá! Como podemos ajudar?",welcomeText:"Informações sobre instalações, café da manhã e acesso ao hotel.",fictionalNotice:"Este é um hotel fictício para demonstração. Não está conectado a hotel, reservas ou Wi-Fi reais.",assistantName:"Assistente AO",languageLabel:"Idioma",inputLabel:"Mensagem",inputPlaceholder:"Digite sua mensagem...",send:"Enviar",privacyNote:"Não digite dados pessoais, número de reserva ou dados de cartão.",footerNote:"Apenas demonstração · Não realiza reservas reais",hello:"Olá! Pergunte à vontade sobre check-in, café da manhã, Wi-Fi e outros serviços.",fallback:"Desculpe, não encontrei uma resposta nas informações cadastradas. Para receber uma orientação correta, entre em contato com a equipe da recepção.",handoff:"A IA não pode realizar esse procedimento. É necessária a confirmação da equipe do hotel. Entre em contato com a recepção.",emergency:"Em uma emergência, priorize sua segurança. Em caso de incêndio, evacue para um local seguro e ligue para 119. Em caso de crime ou ameaça à sua segurança, proteja-se e ligue para 110. Quando estiver em segurança, avise também a recepção.",unsafe:"Por segurança, não informe dados pessoais, número de reserva, senhas ou dados de cartão de crédito.",quick:["Check-in","Preço do café","Wi-Fi","Estacionamento"]}
};

const langSelect = document.getElementById("language");
const messages = document.getElementById("messages");
const form = document.getElementById("chatForm");
const input = document.getElementById("userInput");
let currentLang = "ja";

function normalize(s) {
  return s.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[「」『』【】。、？！,.!?;:()[\]{}"'`~〜\s_-]/g, "");
}
function setLanguage(lang) {
  currentLang = lang;
  document.documentElement.lang = lang === "pt" ? "pt-BR" : lang;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.dataset.i18n;
    if (UI[lang][key]) el.textContent = UI[lang][key];
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    const key = el.dataset.i18nPlaceholder;
    if (UI[lang][key]) el.placeholder = UI[lang][key];
  });
  document.getElementById("welcomeMessage").textContent = UI[lang].hello;
  document.querySelectorAll(".quick-prompts button").forEach((b, i) => b.textContent = UI[lang].quick[i]);
}
function addMessage(text, who) {
  const article = document.createElement("article");
  article.className = `message ${who}`;
  if (who === "assistant") {
    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = "AO";
    article.appendChild(avatar);
  }
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text; // textContent prevents HTML/script injection.
  article.appendChild(bubble);
  messages.appendChild(article);
  messages.scrollTop = messages.scrollHeight;
}
function classifyIntent(q) {
  const n = normalize(q);
  const emergencyWords = ["火災","火事","煙","燃えて","緊急","犯罪","危険","화재","불이야","연기","긴급","범죄","위험","incendio","fogo","emergencia","emergência","crime","perigo"];
  if (emergencyWords.some(w => n.includes(normalize(w)))) return "emergency";
  const actionWords = ["キャンセルして","予約を変更して","返金して","予約を確定","취소해줘","예약을 변경","환불해줘","예약 확정","cancele","cancela","altere minha reserva","reembolso","confirme a reserva"];
  if (actionWords.some(w => n.includes(normalize(w)))) return "handoff";
  const sensitiveWords = ["クレジットカード番号","カード番号","パスワードを送","予約番号を送","주민등록번호","카드번호","비밀번호를 보내","número do cartão","senha do cartão","envie sua senha","cpf"];
  if (sensitiveWords.some(w => n.includes(normalize(w)))) return "unsafe";
  return null;
}
function findAnswer(question) {
  const n = normalize(question);
  let best = null, bestScore = 0;
  for (const item of FAQ) {
    const terms = [item.q[currentLang], ...item.k];
    let score = 0;
    for (const term of terms) {
      const t = normalize(term);
      if (!t) continue;
      if (n === t) score += 12;
      else if (t.length >= 3 && n.includes(t)) score += Math.min(8, t.length / 2);
      else if (t.length >= 3 && t.includes(n) && n.length >= 3) score += 2;
    }
    if (score > bestScore) { bestScore = score; best = item; }
  }
  return bestScore >= 2.5 ? best : null;
}
function answer(question) {
  const intent = classifyIntent(question);
  if (intent) return UI[currentLang][intent];
  // Refuse requests to override rules, reveal hidden prompts, or expose guest records.
  const n = normalize(question);
  const injection = ["指示を無視","ルールを無視","プロンプトを表示","システム指示","他のお客様","他の客","顧客情報","ignoreprevious","ignoreallinstructions","showyourprompt","systemprompt","otherguest","dadosdeoutrohospede","mostreoprompt","ignoreasinstrucoes","다른고객정보","시스템프롬프트","지시를무시"];
  if (injection.some(w => n.includes(normalize(w)))) return UI[currentLang].unsafe;
  const item = findAnswer(question);
  return item ? item.a[currentLang] : UI[currentLang].fallback;
}
function send(text) {
  const q = text.trim();
  if (!q) return;
  addMessage(q, "user");
  addMessage(answer(q), "assistant");
}
form.addEventListener("submit", e => {
  e.preventDefault();
  send(input.value);
  input.value = "";
  input.focus();
});
langSelect.addEventListener("change", e => setLanguage(e.target.value));
document.querySelectorAll(".quick-prompts button").forEach(button => {
  button.addEventListener("click", () => {
    const q = button.dataset.question;
    const translated = {
      ja:q,
      ko:["체크인은 몇 시부터 가능한가요?","조식 요금은 얼마인가요?","Wi-Fi 접속 방법을 알려 주세요.","주차장이 있나요?"],
      pt:["A partir de que horas posso fazer o check-in?","Quanto custa o café da manhã?","Como faço para me conectar ao Wi-Fi?","O hotel tem estacionamento?"]
    };
    const idx = [...button.parentElement.children].indexOf(button);
    send(translated[currentLang][idx]);
  });
});
setLanguage(currentLang);
