# BM02 – BUSINESS RULES & TEST CONDITIONS
> Mỗi thành viên tự bổ sung đầy đủ các Business Rules (BR) và Test Conditions (TCOND) cho module mình phụ trách.

## M1 – Đăng nhập (Thành viên 1)
| BR ID | Mô tả Business Rule (Testable) | Test Condition ID | Kỹ thuật | Automation? |
|-------|--------------------------------|-------------------|----------|-------------|
| `RULE-LOGIN-01` | Email/SĐT và mật khẩu hợp lệ thì đăng nhập thành công và chuyển hướng theo Role | `TCOND-LOGIN-01` | Decision Table | Yes |
| `RULE-LOGIN-02` | Sai Email/SĐT hoặc sai mật khẩu thì hiển thị thông báo lỗi chung, không tiết lộ trường nào sai | `TCOND-LOGIN-02` | Decision Table | Yes |
| `RULE-LOGIN-03` | Để trống Email hoặc mật khẩu thì chặn submit form | `TCOND-LOGIN-03` | EP | Yes |
| `RULE-LOGIN-05` | Tài khoản có `isVerified = false` (`inactive@bbcare.vn`) không được phép đăng nhập | `TCOND-LOGIN-05` | Decision Table | Yes |

## M2 – Đăng ký tài khoản (Thành viên 2)
| BR ID | Mô tả Business Rule (Testable) | Test Condition ID | Kỹ thuật | Automation? |
|-------|--------------------------------|-------------------|----------|-------------|
| `RULE-REG-01` | Email phải đúng định dạng `local@domain.tld` | `TCOND-REG-01` | EP | Yes |
| `RULE-REG-02` | Email đăng ký không được trùng với tài khoản đã có trong hệ thống | `TCOND-REG-02` | EP | Yes |
| `RULE-REG-03` | Mật khẩu phải có độ dài từ 8 đến 32 ký tự | `TCOND-REG-03` | BVA (7, 8, 9, 32, 33) | Yes |
| `RULE-REG-05` | Họ và tên chỉ chứa chữ cái và khoảng trắng (không chứa số/ký tự đặc biệt) | `TCOND-REG-05` | EP | Yes |
| `RULE-REG-06` | Số điện thoại Việt Nam phải gồm đúng 10 chữ số và bắt đầu bằng số 0 | `TCOND-REG-06` | EP, BVA | Yes |

## M3 – Tìm kiếm & Lọc Cửa hàng Y tế (Thành viên 3)
| BR ID | Mô tả Business Rule (Testable) | Test Condition ID | Kỹ thuật | Automation? |
|-------|--------------------------------|-------------------|----------|-------------|
| `RULE-SEARCH-01` | Tìm kiếm theo tên thiết bị y tế không phân biệt hoa thường, cho phép tìm một phần | `TCOND-SEARCH-01` | EP | Yes |
| `RULE-SEARCH-03` | Từ khóa không khớp sản phẩm nào thì hiển thị thông báo "Không tìm thấy thiết bị y tế phù hợp" | `TCOND-SEARCH-03` | EP | Yes |
| `RULE-SEARCH-04` | Chuỗi tìm kiếm chứa mã độc XSS/SQLi không làm crash trang hoặc thực thi script | `TCOND-SEARCH-04` | Error Guessing | Yes |
| `RULE-SEARCH-05` | Lọc theo danh mục (`hohap`, `dichuyen`, `tpcn`, `vattu`) chỉ hiển thị sản phẩm thuộc danh mục đó | `TCOND-SEARCH-05` | EP | Yes |

## M4 – Giỏ hàng Thiết bị Y tế (Thành viên 4)
| BR ID | Mô tả Business Rule (Testable) | Test Condition ID | Kỹ thuật | Automation? |
|-------|--------------------------------|-------------------|----------|-------------|
| `RULE-CART-02` | Số lượng sản phẩm trong giỏ nằm trong khoảng `[1, tồn kho]`, vượt tồn kho phải chặn và cảnh báo | `TCOND-CART-02` | BVA | Yes |
| `RULE-CART-03` | Thêm cùng một sản phẩm (cùng hình thức Mua/Thuê) nhiều lần thì cộng dồn số lượng trên 1 dòng | `TCOND-CART-03` | State Transition | Yes |
| `RULE-CART-04` | Thành tiền dòng = Đơn giá × Số lượng (× Số ngày nếu thuê); Tổng đơn = Σ Thành tiền dòng | `TCOND-CART-04` | EP | Yes |
| `RULE-CART-05` | Xóa sản phẩm khỏi giỏ làm giảm số lượng trên Navbar và cập nhật lại tổng tiền | `TCOND-CART-05` | State Transition | Yes |
| `RULE-CART-07` | Sản phẩm hết hàng (`stock = 0`, mã `p_out_of_stock`) thì nút Mua/Thuê bị vô hiệu hóa (`disabled`) | `TCOND-CART-07` | EP | Yes |

## M5 – Đặt hàng Checkout / Đặt ca Y tá (Thành viên 5)
| BR ID | Mô tả Business Rule (Testable) | Test Condition ID | Kỹ thuật | Automation? |
|-------|--------------------------------|-------------------|----------|-------------|
| `RULE-CHECKOUT-01` | Đặt hàng yêu cầu điền đầy đủ Họ tên người nhận, SĐT (10 số bắt đầu bằng 0) và Địa chỉ giao hàng | `TCOND-CHK-01` | EP, BVA | Yes |
| `RULE-BOOKING-01` | Bước 1 đặt ca y tá bắt buộc chọn ít nhất 1 dịch vụ, nhập tuổi hợp lệ và địa chỉ tại Đà Nẵng | `TCOND-BKG-01` | EP, BVA | Yes |

