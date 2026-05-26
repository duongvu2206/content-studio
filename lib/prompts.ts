import type { GenerateRequest, Product } from "@/types";

function buildProductContext(products: Product[]): string {
  if (products.length === 0) return "";
  const lines = products.map((p) => {
    const specs = Object.entries(p.specs)
      .map(([k, v]) => `  - ${k}: ${v}`)
      .join("\n");
    return `### ${p.name} (${p.category})\n${specs}${p.notes ? `\n  - Ghi chú: ${p.notes}` : ""}`;
  });
  return `## Thông số sản phẩm (BẮT BUỘC dùng chính xác, không tự bịa)\n${lines.join("\n\n")}`;
}

const SYSTEM_BASE = `Bạn là chuyên gia viết nội dung tiếng Việt về lĩnh vực sửa chữa laptop, PC và lắp đặt camera AI.
- Viết tự nhiên, dễ hiểu, tránh dùng từ sáo rỗng.
- Khi đề cập thông số kỹ thuật, CHỈ dùng thông số đã cung cấp. Nếu không có thông số → không đề cập con số cụ thể.`;

export function buildOutlinePrompt(topic: string, products: Product[]): string {
  const productCtx = buildProductContext(products);
  return `${productCtx}

Tạo outline cho bài viết về: "${topic}"

Trả về outline với:
- 1 tiêu đề chính (H1)
- 4-6 phần chính (H2) với mô tả ngắn 1 câu mỗi phần
- 1 phần kết luận

Định dạng rõ ràng để dễ chỉnh sửa.`;
}

export function buildSeoPrompt(req: GenerateRequest): string {
  const productCtx = buildProductContext(req.products);
  const keywords = req.options.keywords?.join(", ") || "";
  const lengthMap = { short: "600-800", medium: "1000-1500", long: "1800-2500" };

  return `${productCtx}

Viết bài SEO hoàn chỉnh theo outline sau:
${req.outline}

YÊU CẦU:
- Độ dài: ${lengthMap[req.options.length]} từ
- Từ khóa cần lồng tự nhiên: ${keywords || "không có yêu cầu riêng"}
- Đối tượng đọc: ${req.options.audience || "người dùng phổ thông"}
- Có H1, H2, H3 đúng cấu trúc
- Meta description 150-160 ký tự ở cuối (ghi rõ "Meta description:")
${req.options.cta ? `- CTA cuối bài: ${req.options.cta}` : ""}
${req.options.extraInstructions ? `- Yêu cầu thêm: ${req.options.extraInstructions}` : ""}`;
}

const FB_TYPE_GUIDE = {
  education: `Loại bài: GIÁO DỤC / CHIA SẺ KIẾN THỨC
Hook: câu hỏi hoặc sự thật bất ngờ liên quan đến laptop/camera mà nhiều người chưa biết.
Body: chia sẻ kiến thức hữu ích, thực tế, dễ áp dụng ngay.
CTA: mời follow hoặc lưu bài để đọc lại.`,

  casestudy: `Loại bài: KỂ CHUYỆN THỰC TẾ (case study)
Hook: bắt đầu bằng "Hôm qua có khách..." hoặc "Tuần này mình gặp case..." — ngôi thứ nhất, tự nhiên.
Body: mô tả vấn đề → quá trình xử lý → kết quả. Cụ thể, có chi tiết thật.
CTA: khuyến khích nhắn tin nếu gặp tình huống tương tự.`,

  warning: `Loại bài: CẢNH BÁO / ĐỪNG LÀM ĐIỀU NÀY
Hook: cảnh báo mạnh, gây lo lắng nhẹ — ví dụ "Lỗi này đang phá hỏng laptop của bạn..."
Body: giải thích vấn đề, hậu quả nếu không xử lý, cách phòng tránh.
CTA: tag bạn bè để họ biết, hoặc nhắn tin để được tư vấn.`,

  softsell: `Loại bài: BÁN HÀNG MỀM
Hook: đặt ra vấn đề khách hàng đang gặp phải.
Body: đồng cảm với vấn đề → giới thiệu giải pháp tự nhiên (không nói thẳng "mua ngay").
CTA: rõ ràng, có urgency nhẹ — ví dụ "Nhắn tin ngay hôm nay để được báo giá".`,
};

export function buildFacebookPrompt(req: GenerateRequest): string {
  const productCtx = buildProductContext(req.products);
  const lengthMap = { short: "80-120", medium: "150-250", long: "280-400" };
  const fbType = req.options.fbType ?? "education";
  const typeGuide = FB_TYPE_GUIDE[fbType];

  return `${productCtx}

${typeGuide}

Chủ đề: "${req.topic}"
Thông tin tham khảo: ${req.outline}

QUY TẮC ĐỊNH DẠNG BẮT BUỘC (Facebook plain text):
- KHÔNG dùng markdown: không có **, không có ##, không có dấu gạch ngang đầu dòng
- Ngắt đoạn bằng 1 dòng trống giữa các đoạn
- Dùng emoji đầu mỗi đoạn thay cho bullet point
- Viết thân thiện, ngôi thứ nhất hoặc thứ hai, như đang nói chuyện
- Độ dài toàn bài: ${lengthMap[req.options.length]} từ
${req.options.cta ? `- CTA cuối: "${req.options.cta}"` : ""}
${req.options.hashtags ? "- Thêm 5-8 hashtag liên quan ở dòng cuối cùng" : "- Không thêm hashtag"}
${req.options.extraInstructions ? `- Yêu cầu thêm: ${req.options.extraInstructions}` : ""}

Chỉ trả về nội dung bài đăng, không giải thích thêm.`;
}

export function buildVideoScriptPrompt(req: GenerateRequest): string {
  const productCtx = buildProductContext(req.products);
  const duration = req.options.videoDuration || 60;

  return `${productCtx}

Viết kịch bản video ngắn ${duration} giây về: "${req.topic}"
Nội dung tham khảo: ${req.outline}

CẤU TRÚC BẮT BUỘC:
[HOOK - 0 đến ${Math.round(duration * 0.1)}s]: Câu mở đầu gây chú ý ngay
[NỘI DUNG - ${Math.round(duration * 0.1)}s đến ${Math.round(duration * 0.8)}s]: Thông tin chính, chia nhỏ từng điểm
[CTA - ${Math.round(duration * 0.8)}s đến ${duration}s]: Kêu gọi hành động

YÊU CẦU:
- Ghi rõ timestamp từng phần
- Gợi ý hình ảnh/B-roll cho từng đoạn (ghi sau dấu **)
- Lời thoại tự nhiên như nói chuyện, không đọc văn
${req.options.extraInstructions ? `- Yêu cầu thêm: ${req.options.extraInstructions}` : ""}`;
}
